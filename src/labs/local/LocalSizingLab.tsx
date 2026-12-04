import { useMemo, useState } from 'react'
import {
  GiB,
  RUNTIME_OVERHEAD_BYTES,
  TIGHT_RATIO,
  bestQuantThatFits,
  contextOptionsFor,
  maxContextThatFits,
  sizeModel,
} from './engine'
import {
  contextOptions,
  localDevices,
  localDevicesById,
  localModels,
  localModelsById,
  localQuants,
  localQuantsById,
} from './presets'
import { ComputedBadge, SimulationBadge } from '../applied/components'
import type { LocalDevice, MemoryPool, Placement, SizingResult } from './engine'

/**
 * 14b · LocalSizingLab
 *
 * 모델 · 양자화 · 컨텍스트 길이 · 장치를 고르면 메모리 예산과 속도 상한을 계산한다.
 * 실제 모델을 내려받거나 실행하지 않는다. 계산식은 원리 파트(메모리·정밀도 장)와 같고,
 * 선택지의 비트 수·대역폭·여유분은 근사값이다.
 */

const COLOR = {
  weights: '#00ffb0',
  kv: '#b8b2fc',
  overhead: '#b5b6fd',
}

function fmtGiB(bytes: number): string {
  const v = bytes / GiB
  return `${v >= 100 ? v.toFixed(0) : v.toFixed(1)} GiB`
}
function fmtCtx(tokens: number): string {
  return tokens >= 1024 ? `${Math.round(tokens / 1024)}K` : String(tokens)
}
function fmtSpeed(tokensPerSec: number): string {
  if (tokensPerSec <= 0) return '—'
  return tokensPerSec >= 10 ? `약 ${Math.round(tokensPerSec)} 토큰/초` : `약 ${tokensPerSec.toFixed(1)} 토큰/초`
}

/** 장치 부류에 가정한 대역폭을 한 줄로. 분할이 가능한 장치는 느린 쪽(시스템 RAM)도 함께 적는다. */
function bandwidthNote(device: LocalDevice): string {
  const fast = `${fastName(device)} 약 ${device.fast.bandwidthGBs} GB/s`
  return device.slow ? `${fast} · 시스템 RAM 약 ${device.slow.bandwidthGBs} GB/s` : fast
}

function fastName(device: LocalDevice): string {
  if (device.kind === 'gpu') return 'GPU 메모리(VRAM)'
  if (device.kind === 'unified') return '통합 메모리'
  return '시스템 RAM'
}

function placementLabel(placement: Placement, device: LocalDevice): string {
  switch (placement) {
    case 'full':
      return device.kind === 'cpu' ? '전부 RAM' : device.kind === 'gpu' ? '전부 GPU' : '전부 올라감'
    case 'partial':
      return 'GPU + RAM 분할'
    case 'slow-only':
      return '전부 RAM (GPU 미사용)'
    default:
      return '올라가지 않음'
  }
}

function verdict(result: SizingResult, device: LocalDevice, totalLayers: number): { tone: 'ok' | 'cancel' | 'fail'; head: string; body: string } {
  const name = fastName(device)
  switch (result.placement) {
    case 'full': {
      const spare = fmtGiB(result.fastUsableBytes - result.totalBytes)
      if (result.tight) {
        return {
          tone: 'cancel',
          head: '올라가지만 빠듯합니다',
          body: `${name}의 ${Math.round(result.fastUsage * 100)}%를 씁니다(여유 ${spare}). 다른 앱이 메모리를 쓰거나 컨텍스트를 늘리면 넘칠 수 있습니다.`,
        }
      }
      return {
        tone: 'ok',
        head: `전부 ${name}에 올라갑니다`,
        body: `사용 가능한 양의 ${Math.round(result.fastUsage * 100)}%를 씁니다(여유 ${spare}).`,
      }
    }
    case 'partial':
      return {
        tone: 'cancel',
        head: 'GPU에 다 올라가지 않아 나눠 올립니다',
        body: `${totalLayers}개 층 중 ${result.fastLayers}개만 GPU에 올라가고 나머지는 시스템 RAM에서 계산됩니다. 동작은 하지만, 토큰마다 모든 층을 거치므로 속도는 느린 쪽 메모리에 끌려갑니다.`,
      }
    case 'slow-only':
      return {
        tone: 'cancel',
        head: 'GPU에 한 층도 올리지 못합니다',
        body: '전부 시스템 RAM에서 계산됩니다. GPU가 있어도 쓰지 못하는 조합입니다.',
      }
    default:
      return {
        tone: 'fail',
        head: '이 장치에는 올라가지 않습니다',
        body: `필요한 양(${fmtGiB(result.totalBytes)})이 사용 가능한 메모리를 넘습니다. 더 작은 모델, 더 낮은 비트, 더 짧은 컨텍스트 중 하나가 필요합니다.`,
      }
  }
}

export function LocalSizingLab() {
  const [modelId, setModelId] = useState<string>('llama-3.1-8b')
  const [quantId, setQuantId] = useState<string>('q4')
  const [ctxChoice, setCtx] = useState<number>(8192)
  const [deviceId, setDeviceId] = useState<string>('gpu-12')

  const model = localModelsById[modelId]
  const quant = localQuantsById[quantId]
  const device = localDevicesById[deviceId]
  const ctxChoices = useMemo(() => contextOptionsFor(model, contextOptions), [model])
  // 모델이 지원하는 길이를 넘는 선택은 그 모델의 최대치로 맞춘다.
  const ctx = Math.min(ctxChoice, model.maxContext)

  const result = useMemo(() => sizeModel(model, quant, ctx, device), [model, quant, ctx, device])
  const v = verdict(result, device, model.layers)

  const byQuant = useMemo(
    () => localQuants.map((q) => ({ quant: q, result: sizeModel(model, q, ctx, device) })),
    [model, ctx, device],
  )
  const bestQuant = useMemo(() => bestQuantThatFits(model, localQuants, ctx, device), [model, ctx, device])
  const maxCtx = useMemo(() => maxContextThatFits(model, quant, ctxChoices, device), [model, quant, ctxChoices, device])

  // 빠른 메모리에 실제로 놓이는 양. 분할이면 올라간 층의 몫만.
  const f = result.placement === 'no-fit' ? 1 : result.fastFraction
  const fastSegments = [
    { label: '가중치', color: COLOR.weights, bytes: result.weightBytes * f },
    { label: 'KV 캐시', color: COLOR.kv, bytes: result.kvBytes * f },
    { label: '런타임 여유', color: COLOR.overhead, bytes: result.overheadBytes },
  ]
  const spilled = result.placement === 'partial' || result.placement === 'slow-only'
  const slowSegments = spilled
    ? [
        { label: '가중치', color: COLOR.weights, bytes: result.weightBytes * (1 - f) },
        { label: 'KV 캐시', color: COLOR.kv, bytes: result.kvBytes * (1 - f) },
      ]
    : []

  const gpuLayersArg =
    device.kind === 'cpu' ? '0' : result.placement === 'full' ? 'all' : String(result.fastLayers)

  return (
    <div className="tool-lab local-lab">
      {/* 1 · 선택 */}
      <div className="local-controls">
        <ChoiceRow
          label="모델"
          hint="파라미터 수가 가중치 크기를, 층 수와 헤드 구성이 KV 캐시 크기를 정합니다."
          options={localModels.map((m) => ({ id: m.id, label: m.label }))}
          value={modelId}
          onChange={setModelId}
        />
        <ChoiceRow
          label="양자화"
          hint={`${quant.label} · 가중치당 평균 약 ${quant.bitsPerWeight}비트 · ${quant.note}`}
          options={localQuants.map((q) => ({ id: q.id, label: q.label }))}
          value={quantId}
          onChange={setQuantId}
        />
        <ChoiceRow
          label="컨텍스트 길이"
          hint={`${ctx.toLocaleString()}토큰까지 한 번에 볼 수 있게 자리를 잡아 둡니다. 길수록 KV 캐시가 커집니다.`}
          options={ctxChoices.map((c) => ({ id: String(c), label: fmtCtx(c) }))}
          value={String(ctx)}
          onChange={(id) => setCtx(Number(id))}
        />
        <ChoiceRow
          label="장치"
          hint={`${device.note} 대역폭(가정): ${bandwidthNote(device)}.`}
          options={localDevices.map((d) => ({ id: d.id, label: d.label }))}
          value={deviceId}
          onChange={setDeviceId}
        />
      </div>

      {/* 2 · 판정 */}
      <div className={`tool-terminal tool-terminal-${v.tone} local-verdict`} role="status" aria-live="polite">
        <b>{v.head}.</b> {v.body}
      </div>

      {/* 3 · 메모리 예산 */}
      <section className="tool-panel" aria-labelledby="local-budget-title">
        <div className="tool-panel-head">
          <div className="tool-panel-title" id="local-budget-title">메모리 예산</div>
          <ComputedBadge ariaLabel="크기와 배치는 실제 코드로 계산" />
        </div>
        <div className="tool-panel-hint">
          칸 전체가 메모리 용량이고, 세로선은 운영체제·다른 앱 몫을 뺀 <b>사용 가능한 양</b>입니다.
        </div>
        <ul className="loop-legend" aria-label="막대 색 범례">
          <li><span className="loop-legend-swatch" style={{ backgroundColor: COLOR.weights }} aria-hidden="true" />가중치</li>
          <li><span className="loop-legend-swatch" style={{ backgroundColor: COLOR.kv }} aria-hidden="true" />KV 캐시</li>
          <li><span className="loop-legend-swatch" style={{ backgroundColor: COLOR.overhead }} aria-hidden="true" />런타임 여유</li>
        </ul>
        <PoolBar title={fastName(device)} pool={device.fast} segments={fastSegments} />
        {spilled && device.slow ? (
          <PoolBar title="시스템 RAM (GPU에 못 올린 층)" pool={device.slow} segments={slowSegments} />
        ) : null}
      </section>

      {/* 4 · 숫자 · 실행 설정 */}
      <div className="tool-grid local-grid">
        <section className="tool-panel" aria-labelledby="local-numbers-title">
          <div className="tool-panel-head">
            <div className="tool-panel-title" id="local-numbers-title">계산 내역</div>
            <ComputedBadge ariaLabel="아래 숫자는 실제 코드로 계산" />
          </div>
          <dl className="loop-totals mono local-numbers">
            <div>
              <dt>가중치 = 파라미터 × 비트 ÷ 8</dt>
              <dd>{fmtGiB(result.weightBytes)}</dd>
            </div>
            <div>
              <dt>KV 캐시 = 토큰당 {Math.round(result.kvBytesPerToken / 1024)} KiB × {ctx.toLocaleString()}</dt>
              <dd>{fmtGiB(result.kvBytes)}</dd>
            </div>
            <div>
              <dt>런타임 여유 (가정)</dt>
              <dd>{fmtGiB(result.overheadBytes)}</dd>
            </div>
            <div className="local-total">
              <dt>합계</dt>
              <dd>{fmtGiB(result.totalBytes)}</dd>
            </div>
            <div>
              <dt>{fastName(device)} 중 사용 가능</dt>
              <dd>{fmtGiB(result.fastUsableBytes)}</dd>
            </div>
            <div>
              <dt>배치</dt>
              <dd>
                {placementLabel(result.placement, device)}
                {result.placement === 'partial' ? ` (${result.fastLayers}/${model.layers}층)` : ''}
              </dd>
            </div>
            {result.placement !== 'slow-only' && result.placement !== 'no-fit' ? (
              <div>
                <dt>{fastName(device)} 대역폭 (가정)</dt>
                <dd>약 {device.fast.bandwidthGBs} GB/s</dd>
              </div>
            ) : null}
            {spilled && device.slow ? (
              <div>
                <dt>시스템 RAM 대역폭 (가정)</dt>
                <dd>약 {device.slow.bandwidthGBs} GB/s</dd>
              </div>
            ) : null}
            <div className="local-total">
              <dt>속도 상한 = 대역폭 ÷ 가중치</dt>
              <dd>{fmtSpeed(result.tokensPerSecBound)}</dd>
            </div>
          </dl>
          <div className="dim" style={{ fontSize: 11, lineHeight: 1.6 }}>
            속도 상한은 "토큰 하나를 만들 때마다 가중치 전체를 메모리에서 한 번 읽는다"는 가정의 이론값입니다.
            분할 상태에서는 GPU 쪽 바이트 ÷ GPU 대역폭과 RAM 쪽 바이트 ÷ RAM 대역폭을 더한 시간으로 계산합니다.
            실제 속도는 이보다 낮고, 입력이 길면 첫 토큰이 나오기까지의 시간이 따로 듭니다.
          </div>
          <ul className="local-suggestions">
            <li>
              이 컨텍스트에서 전부 올라가는 가장 높은 정밀도:{' '}
              <b>{bestQuant ? bestQuant.label : '없음'}</b>
            </li>
            <li>
              {quant.label}에서 전부 올라가는 가장 긴 컨텍스트:{' '}
              <b>{maxCtx !== null ? `${fmtCtx(maxCtx)} (${maxCtx.toLocaleString()}토큰)` : '없음'}</b>
            </li>
          </ul>
        </section>

        <section className="tool-panel" aria-labelledby="local-cmd-title">
          <div className="tool-panel-head">
            <div className="tool-panel-title" id="local-cmd-title">이 설정을 실행 도구에 옮기면</div>
            <SimulationBadge ariaLabel="명령은 예시이며 이 페이지에서 실행되지 않음" />
          </div>
          <div className="tool-panel-hint">
            위에서 고른 컨텍스트 길이와 GPU에 올릴 층 수를 그대로 넣은 명령 예시입니다. 이 페이지는 아무것도 실행하지 않습니다.
          </div>
          {result.placement === 'no-fit' ? (
            <div className="dim local-no-cmd">이 조합은 올라가지 않아 명령을 만들지 않았습니다. 위 선택을 바꿔 보세요.</div>
          ) : (
            <pre className="tool-doc-body local-cmd">{`# llama.cpp 계열 서버
llama-server -m <모델>-${quant.label}.gguf \\
  -c ${ctx} -ngl ${gpuLayersArg} \\
  --host 127.0.0.1 --port 8080

# Ollama (서버를 띄울 때 컨텍스트 길이 지정)
OLLAMA_CONTEXT_LENGTH=${ctx} ollama serve`}</pre>
          )}
          <div className="dim" style={{ fontSize: 11, lineHeight: 1.6 }}>
            <span className="mono">-c</span>는 컨텍스트 길이, <span className="mono">-ngl</span>은 GPU에 올릴 층 수입니다.
            명령과 기본값은 도구 버전에 따라 바뀌므로 쓰기 전에 공식 문서를 확인하세요.
          </div>
        </section>
      </div>

      <section className="tool-panel" aria-labelledby="local-quant-title">
        <div className="tool-panel-head">
          <div className="tool-panel-title" id="local-quant-title">같은 모델 · 양자화별 비교</div>
          <ComputedBadge ariaLabel="양자화별 크기와 배치는 실제 코드로 계산" />
        </div>
        <div className="tool-panel-hint">
          비트를 낮추면 작아지고 빨라지지만 가중치의 오차가 커집니다. 품질이 얼마나 떨어지는지는 이 표가 알려 주지 않습니다.
        </div>
        <div className="hscroll-inner">
          <table className="loop-compare local-quant-table">
            <thead>
              <tr>
                <th scope="col">양자화</th>
                <th scope="col">평균 비트</th>
                <th scope="col">가중치</th>
                <th scope="col">합계</th>
                <th scope="col">배치</th>
                <th scope="col">속도 상한</th>
              </tr>
            </thead>
            <tbody>
              {byQuant.map(({ quant: q, result: r }) => (
                <tr key={q.id} className={q.id === quantId ? 'current' : ''}>
                  <th scope="row">{q.label}</th>
                  <td className="mono">{q.bitsPerWeight}</td>
                  <td className="mono">{fmtGiB(r.weightBytes)}</td>
                  <td className="mono">{fmtGiB(r.totalBytes)}</td>
                  <td>
                    {r.placement === 'full' ? '✓ ' : r.placement === 'no-fit' ? '✗ ' : '△ '}
                    {placementLabel(r.placement, device)}
                    {r.placement === 'partial' ? ` ${r.fastLayers}/${model.layers}` : ''}
                  </td>
                  <td className="mono">{fmtSpeed(r.tokensPerSecBound)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="tool-defaults dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
        <b>이 계산의 가정.</b> KV 캐시는 fp16(값 하나에 2바이트)으로 유지 · 런타임 여유 {fmtGiB(RUNTIME_OVERHEAD_BYTES)} 고정 ·
        사용 가능한 양의 {Math.round(TIGHT_RATIO * 100)}%를 넘으면 빠듯으로 표시 · 장치의 대역폭과 운영체제 몫은 부류별 근사값.
        실제 파일 크기는 층마다 비트 수가 달라 조금 다르고, 실제 사용량은 런타임과 설정에 따라 위아래로 움직입니다.
        모델은 크기 감각을 위한 예시이며 추천 목록이 아닙니다.
      </div>
    </div>
  )
}

function ChoiceRow({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string
  hint: string
  options: { id: string; label: string }[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <div className="local-choice">
      <div className="mono mute local-choice-label">{label}</div>
      <div className="local-choice-buttons" role="radiogroup" aria-label={label}>
        {options.map((o) => {
          const active = o.id === value
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`local-choice-btn${active ? ' active' : ''}`}
              onClick={() => onChange(o.id)}
            >
              {o.label}
            </button>
          )
        })}
      </div>
      <div className="dim local-choice-hint">{hint}</div>
    </div>
  )
}

function PoolBar({
  title,
  pool,
  segments,
}: {
  title: string
  pool: MemoryPool
  segments: { label: string; color: string; bytes: number }[]
}) {
  const capacity = pool.totalGiB * GiB
  const usable = Math.max(0, pool.totalGiB - pool.reservedGiB) * GiB
  const used = segments.reduce((a, s) => a + s.bytes, 0)
  const scale = Math.max(capacity, used)
  const over = used > usable
  return (
    <div className="local-pool">
      <div className="mono local-pool-head">
        <span>{title}</span>
        <span className={over ? 'loop-over' : ''}>
          {fmtGiB(used)} / 사용 가능 {fmtGiB(usable)} (전체 {pool.totalGiB} GiB){over ? ' · 초과' : ''}
        </span>
      </div>
      <div className="loop-bar-track">
        <span
          className="loop-reserve-zone"
          style={{ left: `${(usable / scale) * 100}%`, width: `${((capacity - usable) / scale) * 100}%` }}
          aria-hidden="true"
        />
        <div className="loop-bar" style={{ width: `${(used / scale) * 100}%` }} role="img" aria-label={`${title} 사용량 ${fmtGiB(used)}`}>
          {segments
            .filter((s) => s.bytes > 0)
            .map((s) => (
              <span
                key={s.label}
                className="loop-bar-seg"
                style={{ flexGrow: s.bytes, backgroundColor: s.color }}
                title={`${s.label} · ${fmtGiB(s.bytes)}`}
              />
            ))}
        </div>
        <span className="loop-window-mark" style={{ left: `${(usable / scale) * 100}%` }} aria-hidden="true" />
      </div>
    </div>
  )
}
