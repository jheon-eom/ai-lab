import { useEffect, useRef, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

type Stage = {
  id: string
  title: string
  where: string
  detail: string
  color: string
}

const stages: Stage[] = [
  {
    id: 'input',
    title: '프롬프트 입력',
    where: 'CPU (호스트 메모리)',
    detail: '"오늘 날씨는" 이라는 UTF-8 바이트 열이 CPU 메모리에 있음.',
    color: '#9a9aa8',
  },
  {
    id: 'tokenize',
    title: '① 토크나이저',
    where: 'CPU',
    detail: '문자열을 BPE 병합 규칙으로 [12034, 5821, 12] 같은 정수 시퀀스로 변환.',
    color: '#7c5cff',
  },
  {
    id: 'copy',
    title: 'PCIe 전송',
    where: 'CPU → GPU',
    detail: '토큰 id 몇 개(수십~수천 바이트)를 GPU HBM으로 복사. 데이터가 작아 이 전송 자체는 보통 병목이 아니고, 실제 병목은 GPU 안에서 시작된다.',
    color: '#ff8c5a',
  },
  {
    id: 'embed',
    title: '② 임베딩 lookup',
    where: 'GPU HBM',
    detail: '[vocab, d] 임베딩 행렬에서 해당 행들을 뽑아 [seq_len, d] 텐서를 만듦.',
    color: '#ffb84d',
  },
  {
    id: 'attn',
    title: '③ Attention',
    where: 'GPU Tensor Core',
    detail: 'Q·Kᵀ / √d → softmax → V. Multi-head 병렬. KV 캐시에 K, V 저장.',
    color: '#00ffb0',
  },
  {
    id: 'ffn',
    title: '④ FFN / MLP',
    where: 'GPU Tensor Core',
    detail: '확대(d → 4d) → 활성화 → 축소(4d → d). 이 층이 파라미터의 대부분.',
    color: '#00d4ff',
  },
  {
    id: 'stack',
    title: '× N 블록 반복',
    where: 'GPU',
    detail: '위 두 서브층을 32~80번 반복. 각 반복마다 HBM에서 가중치를 스트리밍.',
    color: '#5bffc9',
  },
  {
    id: 'logits',
    title: '⑤ 최종 Linear → logits',
    where: 'GPU',
    detail: '마지막 은닉 벡터를 vocab 크기(예: 128,000)로 사영. [seq_len, vocab].',
    color: '#ff5c7c',
  },
  {
    id: 'sample',
    title: 'softmax + 샘플링',
    where: 'GPU (또는 CPU)',
    detail: '마지막 위치의 logits에 temperature → softmax → top-p → 하나 뽑기.',
    color: '#ffb84d',
  },
  {
    id: 'append',
    title: '토큰 반환 · 루프',
    where: 'CPU',
    detail: '뽑힌 토큰 id를 문자로 되돌리고, 다시 시퀀스 끝에 붙여 처음부터 반복.',
    color: '#00ffb0',
  },
]

export function FullPipelineChapter() {
  const [idx, setIdx] = useState(0)
  const [running, setRunning] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    timer.current = window.setInterval(() => {
      setIdx((i) => {
        if (i >= stages.length - 1) {
          setRunning(false)
          return i
        }
        return i + 1
      })
    }, 1200)
    return () => {
      if (timer.current) window.clearInterval(timer.current)
    }
  }, [running])

  return (
    <>
      <ChapterHeader
        eyebrow="14 · 통합"
        title="한 토큰이 GPU 사이클로 번역되는 여정"
        lead="지금까지의 모든 조각을 한 줄로 이어봅시다. '오늘 날씨는' 이라는 4~5개 토큰이 어떻게 '맑음' 이라는 다음 토큰이 되어 돌아오는지."
      />

      <section className="section">
        <div className="hstack">
          <button className={running ? '' : 'primary'} onClick={() => setRunning((r) => !r)}>
            {running ? '⏸ pause' : '▶ 재생'}
          </button>
          <button
            onClick={() => {
              setRunning(false)
              setIdx(0)
            }}
          >
            reset
          </button>
          <span className="chip">step {idx + 1}/{stages.length}</span>
        </div>

        <div className="card padded" style={{ marginTop: 20 }}>
          {stages.map((s, i) => {
            const active = i === idx
            const done = i < idx
            return (
              <div
                key={s.id}
                onClick={() => setIdx(i)}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '32px 200px 1fr',
                  gap: 14,
                  padding: '12px 10px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: active ? '#0a1512' : 'transparent',
                  border: `1px solid ${active ? s.color + '77' : 'transparent'}`,
                  opacity: done ? 0.55 : 1,
                  transition: 'all 200ms ease',
                  margin: '2px 0',
                }}
              >
                <div
                  className="mono"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: active ? s.color : '#151519',
                    color: active ? '#001' : 'var(--text-mute)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: active ? s.color : 'var(--text)' }}>{s.title}</div>
                  <div className="mono dim" style={{ fontSize: 11 }}>{s.where}</div>
                </div>
                <div className="dim" style={{ fontSize: 13, alignSelf: 'center' }}>{s.detail}</div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="section">
        <h3>정리: 왜 이런 구조인가</h3>
        <div className="grid-2">
          <Q q="왜 첫 토큰이 오래 걸리나?" a="Prefill 단계에서 프롬프트 전체 토큰의 K, V를 처음부터 계산해야 함. 여기서는 attention이 O(N²)에 가까워 프롬프트 길이에 민감함." />
          <Q q="왜 배치가 저렴한가?" a="가중치를 한 번 HBM에서 읽어 여러 시퀀스에 재사용. Decode처럼 memory-bound인 상황에서 처리량이 거의 배수로 증가." />
          <Q q="왜 GPU가 없으면 느린가?" a="Tensor Core만큼 대량 MAC을 병렬로 실행할 회로가 CPU엔 없음. 곱셈 자체보다 병렬성과 HBM 대역폭이 부족." />
          <Q q="왜 컨텍스트 늘리면 급격히 느려지나?" a="Prefill의 Q·Kᵀ 연산이 O(N²)로 늘고, decode에서는 스텝마다 커진 KV 캐시를 HBM에서 다시 읽어야 해 memory-bound가 더 심해진다." />
          <Q q="왜 양자화가 도움 되나?" a="Decode가 HBM 대역폭 병목이라 가중치 바이트 수가 줄면 그만큼 빨리 스트리밍됨. INT4면 fp16 대비 대역폭 부담이 대략 1/4." />
          <Q q="왜 답이 매번 다를 수 있나?" a="모델 forward 자체는 (같은 하드웨어·같은 순서로 돌리면) 결정적이지만, 실제 답의 다양성은 마지막 sampling 단계의 randomness에서 온다. 서빙에서는 배치 구성이나 커널 스케줄에 따라 미세한 부동소수점 차이가 생겨 완벽한 재현이 어려울 수도 있다." />
        </div>
      </section>

      <section className="section">
        <h3>Prefill vs Decode — 시간·자원 비교</h3>
        <PrefillDecodeCompare />
      </section>

      <section className="section">
        <h3>실제 병목은 어디에 있는가</h3>
        <div className="callout warn">
          <b>흔한 오해</b>: "CPU→GPU로 토큰 id를 PCIe로 보내는 데서 느려진다."
          실제로는 토큰 id 텐서는 <b>KB 단위</b>라 PCIe 전송 자체는 대부분의 서빙에서 유의미한 병목이 아닙니다.
          이 챕터의 다이어그램은 <b>흐름을 눈에 보이게 하려는 목적</b>이지, 각 화살표의 시간 비중을 그대로 반영하지 않습니다.
        </div>
        <div className="card padded">
          <div style={{ fontWeight: 600, marginBottom: 8 }}>진짜로 시간을 잡아먹는 곳</div>
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li><b>Decode 단계의 HBM 대역폭</b> — 매 토큰마다 모델 가중치(수십~수백 GB)와 KV 캐시를 HBM에서 다시 읽음.
              70B fp16 · batch 1 · H100(HBM3, 3.35 TB/s)에서 이론 하한이 이미 <b>수십 ms/token</b> 수준.</li>
            <li><b>KV 캐시 크기와 대역폭</b> — 컨텍스트가 길어질수록 KV 캐시가 커져 매 스텝 읽어야 할 바이트가 늘어남.
              긴 컨텍스트에서 후반부로 갈수록 초당 토큰 수가 서서히 줄어드는 주된 원인.</li>
            <li><b>Prefill의 대량 MatMul</b> — 프롬프트가 길면 이 부분은 compute-bound에 가까워지고, Tensor Core FLOPs가 병목.</li>
            <li><b>멀티 GPU 통신</b> — 모델이 한 GPU에 못 들어가면 tensor/pipeline parallel로 나눔. 이때 NVLink/NVSwitch·InfiniBand
              위의 all-reduce/all-gather가 스텝마다 추가됨. 여기가 병목이면 GPU가 놀아도 답이 안 나옴.</li>
            <li><b>배치 구성·스케줄링</b> — 요청마다 프롬프트 길이/생성 길이가 다르면 GPU 활용률이 떨어짐.
              vLLM 등이 <b>continuous batching + PagedAttention</b>으로 이 낭비를 줄이는 이유.</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="callout">
          <b>여기까지 오셨다면</b> — 이제 프롬프트 한 개를 던졌을 때 실리콘 위에서 무엇이 실제로 일어나는지
          층별로 그릴 수 있게 된 겁니다. 다음 단계는: 이 조각을 직접 코드로 구현해 보기 (nanoGPT, llama.cpp 코드 읽기).
        </div>
      </section>
    </>
  )
}

function PrefillDecodeCompare() {
  const [promptLen, setPromptLen] = useState(2000)
  const [genLen, setGenLen] = useState(200)

  // very rough model: Llama 3 70B on H100, batch=1
  // prefill: compute-bound, throughput ~1000 tokens/sec/GPU as a rough number
  const prefillTPS = 1000
  const decodeTPS = 22 // ~45 ms/token
  const prefillMs = (promptLen / prefillTPS) * 1000
  const decodeMs = (genLen / decodeTPS) * 1000
  const totalMs = prefillMs + decodeMs
  const ttft = prefillMs
  const tpot = 1000 / decodeTPS

  const totalWidth = Math.max(prefillMs, decodeMs, 1)

  const rows: [string, string, string][] = [
    ['입력 크기', `프롬프트 ${promptLen} tokens`, `이전 KV + Q 1 token`],
    ['연산 특성', 'compute-bound', 'memory-bound'],
    ['Attention 복잡도', 'O(N²)', 'O(N) per step'],
    ['주 병목', 'Tensor Core FLOPs', 'HBM 대역폭'],
    ['GPU 활용률', '높음 (~50~80%)', '낮음 (~10~30%)'],
    ['배치 이득', '작음', '큼 (여러 시퀀스 공유)'],
    ['KV 캐시', '이 단계에서 생성', '매 스텝 재사용 + 커짐'],
  ]

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>같은 요청, 다른 두 단계</div>
          <div className="dim" style={{ fontSize: 13 }}>
            70B 모델, H100 SXM, batch=1 기준의 <b>감각용 근사</b>. 실제 값은 서빙 스택과 세부 세팅에 크게 좌우됩니다.
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>프롬프트 길이: {promptLen} tokens</div>
          <input
            type="range" min="100" max="16000" step="100" value={promptLen}
            onChange={(e) => setPromptLen(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>생성 길이: {genLen} tokens</div>
          <input
            type="range" min="20" max="2000" step="10" value={genLen}
            onChange={(e) => setGenLen(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 22, marginBottom: 6 }}>시간 (ms) — bar 길이가 실제 시간에 비례</div>
      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 90px', gap: 10, rowGap: 6, alignItems: 'center' }}>
        <div className="mono" style={{ fontSize: 12, color: '#ff5c7c' }}>Prefill</div>
        <div style={{ height: 22, background: '#0a0a0a', borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${(prefillMs / totalWidth) * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #ff5c7caa, #ff5c7c55)',
            }}
          />
        </div>
        <div className="mono" style={{ fontSize: 12, textAlign: 'right', color: '#ff5c7c' }}>
          {prefillMs.toFixed(0)} ms
        </div>

        <div className="mono" style={{ fontSize: 12, color: '#00ffb0' }}>Decode</div>
        <div style={{ height: 22, background: '#0a0a0a', borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${(decodeMs / totalWidth) * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #00ffb0aa, #00ffb055)',
            }}
          />
        </div>
        <div className="mono" style={{ fontSize: 12, textAlign: 'right', color: '#00ffb0' }}>
          {decodeMs.toFixed(0)} ms
        </div>
      </div>

      <div className="hstack" style={{ marginTop: 14 }}>
        <span className="chip" style={{ color: '#ff5c7c', borderColor: '#ff5c7c55' }}>
          TTFT = {ttft.toFixed(0)} ms
        </span>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>
          TPOT = {tpot.toFixed(0)} ms / token
        </span>
        <span className="chip">total ≈ {(totalMs / 1000).toFixed(2)} s</span>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 20, marginBottom: 8 }}>단계별 특성 비교</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 560 }}>
          <thead>
            <tr style={{ color: 'var(--text-mute)' }}>
              <th style={cellTh}></th>
              <th style={{ ...cellTh, color: '#ff5c7c' }}>Prefill</th>
              <th style={{ ...cellTh, color: '#00ffb0' }}>Decode</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, prefill, decode]) => (
              <tr key={label}>
                <td style={{ ...cellTd, color: 'var(--text-dim)', fontFamily: 'inherit' }}>{label}</td>
                <td style={cellTd}>{prefill}</td>
                <td style={cellTd}>{decode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
        · 프롬프트가 길어지면 <b>TTFT</b>가 선형~제곱으로 커짐 (attention O(N²) 때문에).<br />
        · 생성이 길어지면 <b>총 시간</b>이 TPOT × 생성 토큰 수로 커지고, KV 캐시가 커져 TPOT도 서서히 증가.<br />
        · 배치가 커지면 decode 처리량이 거의 배수로 증가 — 그래서 서빙에서는 continuous batching이 핵심.
      </div>
    </div>
  )
}

const cellTh: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 10px',
  borderBottom: '1px solid var(--border)',
  fontWeight: 500,
  fontFamily: 'var(--mono)',
  fontSize: 11,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
}
const cellTd: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--border)',
  fontFamily: 'var(--mono)',
  fontSize: 12,
}

function Q({ q, a }: { q: string; a: string }) {
  return (
    <div className="card">
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{q}</div>
      <div className="dim" style={{ fontSize: 13 }}>{a}</div>
    </div>
  )
}
