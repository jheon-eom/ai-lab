import { useState } from 'react'
import { Choices } from './Choices'
import { SourceFile } from './SourceFile'
import { IncidentRecord, type PositionState } from './Position'
import type { MaskState } from './Mask'
import type { HeadsState } from './Heads'
import { formats, assess } from './positionData'
import { blockFile, blockRun, variants, tasks, vec, fmtBlock } from './blockData'
import './backprop.css'
import './block.css'

export type BlockState = {
  first?: number
  cause?: number
  consulted?: boolean
  mode?: number
  step?: number
  retry?: number
  decision?: number
  transfer?: number
}
const forecasts = [
  '응답 근거가 전달되지 않았다',
  'MLP가 만든 관계 신호가 빠졌다',
  '두 잔차와 MLP가 모두 연결됐다',
  '입력 정규화가 빠져 대기열 신호가 약해졌다',
  '두 수치를 넘겨줄 둘째 잔차가 끊겼다',
]
const actions = ['첫 버전 유지', '재도전 버전 채택', '자동 요약 보류 · 원문 인계']
const phases = ['입력 정규화', '어텐션과 잔차', 'MLP 변환', '출력과 잔차']
function Summary({ mode, reveal }: { mode: number; reveal: boolean }) {
  const { included, hits } = blockRun(mode)
  return (
    <article className="j-surface">
      <small>{reveal ? variants[mode] : '버전 ' + variants[mode][0]} · 같은 원문 12토큰</small>
      <h2>요약에 남은 항목 {hits}/3</h2>
      <div className="j-output">{tasks.filter((_, i) => included[i]).join(' · ')}</div>
      {reveal && (
        <p>
          {hits === 3
            ? '필수 항목을 모두 보존했습니다.'
            : '누락 · ' + tasks.filter((_, i) => !included[i]).join(', ')}
        </p>
      )}
    </article>
  )
}
function Residual({ second, mode, active }: { second: boolean; mode: number; active: boolean }) {
  const cut = mode === (second ? 4 : 0)
  const name = second ? '둘째 잔차' : '첫 잔차'
  const branch = second ? 'MLP' : '어텐션'
  const off = second && mode === 1
  const skip = !second && mode === 3
  const input = second ? 'h' : 'X'
  const output = second ? 'y' : 'h'
  return (
    <svg
      className="tb-flow"
      data-active={active}
      viewBox="0 0 300 106"
      role="img"
      aria-label={
        input +
        '에서 ' +
        output +
        '까지 · ' +
        name +
        (cut ? ' 끊김' : ' 연결') +
        ' · 정규화 ' +
        (skip ? '생략' : '적용') +
        ' · ' +
        branch +
        (off ? ' 제거' : ' 적용')
      }
    >
      <g className={cut ? 'tb-cut' : 'tb-wire'}>
        <path d="M31 74 V34 Q31 28 37 28 H243 Q249 28 249 34 V57" />
        <path d="M244 51 L249 57 L254 51" />
        <text x="140" y="18">
          {name}
          {cut ? ' 끊김' : ''}
        </text>
      </g>
      <path
        className="tb-main"
        d="M22 74 H232 M226 69 L232 74 L226 79 M264 74 H280 M274 69 L280 74 L274 79"
      />
      <text x="12" y="79">
        {input}
      </text>
      <text x="290" y="79">
        {output}
      </text>
      <g className={skip ? 'tb-cut' : ''}>
        <rect x="47" y="57" width="73" height="34" rx="7" />
        <text x="83" y="79">
          {skip ? '정규화 생략' : '정규화'}
        </text>
      </g>
      <g className={off ? 'tb-cut' : ''}>
        <rect x="139" y="57" width="74" height="34" rx="7" />
        <text x="176" y="79">
          {off ? 'MLP 제거' : branch}
        </text>
      </g>
      <circle cx="249" cy="74" r="13" />
      <text x="249" y="79">
        {cut ? '→' : '+'}
      </text>
    </svg>
  )
}
function Trace({
  run,
  step,
  change,
}: {
  run: ReturnType<typeof blockRun>
  step: number
  change: (n: number) => void
}) {
  const { mode, x, z, a, ctx, h, u, hidden, m, y, thresholds, included } = run
  const stages = [
    {
      title: '두 근거를 토큰별로 정규화합니다',
      rows: [
        ['대기열 입력', vec(x[0])],
        ['정규화 경로의 대기열', vec(z[0])],
        ['응답 입력', vec(x[1])],
        ['정규화 경로의 응답', vec(z[1])],
      ],
      note:
        mode === 3
          ? '정규화를 건너뛰어 원래 숫자가 그대로 어텐션에 들어갑니다.'
          : '각 행에서 평균을 빼고 표준편차에 가까운 값으로 나눕니다. 원본은 잔차 경로에 남습니다.',
    },
    {
      title: '응답에 대기열 단서를 더합니다',
      rows: [
        ['대기열과 응답의 가중치', vec(a)],
        ['어텐션 출력', vec(ctx)],
        ['첫 잔차', mode === 0 ? '경로 제거' : vec(x[1])],
        ['중간 상태 h', vec(h)],
      ],
      note:
        mode === 0
          ? '대기열을 읽어도 응답을 보존할 첫 좌표가 사라집니다.'
          : '마지막 토큰의 질문으로 두 행을 읽습니다. 어텐션은 둘째 칸을 채우고 잔차는 첫 칸을 지킵니다.',
    },
    {
      title: '두 신호를 결합해 관계를 표시합니다',
      rows: [
        ['중간 상태 h', vec(h)],
        ['두 번째 정규화', vec(u)],
        ['ReLU로 결합', fmtBlock(hidden)],
        ['MLP 출력', vec(m)],
      ],
      note:
        mode === 1
          ? '은닉값은 계산했지만 출력으로 보내지 않아 관계를 쓸 수 없습니다.'
          : '정규화한 첫 두 칸을 더하고 1을 뺍니다. ReLU로 음수를 0으로 만든 뒤 셋째 칸으로 보냅니다.',
    },
    {
      title: '두 수치와 관계를 함께 넘깁니다',
      rows: [
        ['둘째 잔차', mode === 4 ? '경로 제거' : vec(h)],
        ['MLP 출력', vec(m)],
        ['최종 출력 y', vec(y)],
        ['요약 판정 기준', vec(thresholds)],
      ],
      note:
        mode === 4
          ? '관계는 남지만 중간 상태의 두 수치가 전달되지 않습니다.'
          : '각 칸이 기준 이상이면 요약기가 원문에서 대응하는 항목을 가져옵니다.',
    },
  ]
  const current = stages[step]
  return (
    <section className="j-surface bp-review">
      <small>마지막 토큰 한 개 추적 · 좌표 순서는 응답 / 대기열 / 관계</small>
      <h2>어느 경로에서 정보가 빠졌나요?</h2>
      <p>
        위쪽 선은 원래 값을 더하는 잔차 경로입니다. 점선은 제거한 연결이나 연산입니다. 단계를 고른 뒤 버전을
        바꿔 보세요.
      </p>
      <div className="tb-diagram">
        <Residual mode={mode} second={false} active={step < 2} />
        <Residual mode={mode} second active={step >= 2} />
      </div>
      <div className="tb-path" role="group" aria-label="블록 계산 단계">
        {phases.map((label, i) => (
          <button key={label} aria-pressed={step === i} onClick={() => change(i)}>
            <small>0{i + 1}</small>
            {label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <h3>{current.title}</h3>
        {current.rows.map(([label, value]) => (
          <div key={label} className="bp-row">
            {label}
            <b>{value}</b>
          </div>
        ))}
        <p>{current.note}</p>
        <div className="tb-output">
          {tasks.map((label, i) => (
            <div key={label} data-kept={included[i]}>
              <small>{label}</small>
              <b>
                {fmtBlock(y[i])} {included[i] ? '≥' : '<'} {thresholds[i]}
              </b>
              {included[i] ? '포함' : '누락'}
            </div>
          ))}
        </div>
      </div>
      <p>
        입력의 1은 해당 근거가 있다는 표시입니다. 최종 신호가 기준 이상이면 요약기가 원문에서 문구를
        가져옵니다. 기준값은 실습용입니다.
      </p>
    </section>
  )
}
export function ChapterRecord({
  position,
  mask,
  heads,
}: {
  position: PositionState
  mask: MaskState
  heads: HeadsState
}) {
  return (
    <>
      {' '}
      <details className="mission">
        <summary>대기열 기록 순서 · 이전 실습</summary>
        {position.first !== undefined && (
          <p>
            첫 메모 · {formats[position.first]} · {assess(position.first).hits}/2
          </p>
        )}
        {position.retry !== undefined && (
          <p>
            재도전 · {formats[position.retry]} · {assess(position.retry).hits}/2
          </p>
        )}
        <a href="#lab/position">측정 순서 다시 보기</a>
      </details>
      <IncidentRecord mask={mask} heads={heads} />
    </>
  )
}
export default function Block({
  stage,
  state,
  update,
  restart,
  position,
  mask,
  heads,
}: {
  stage: number
  state: BlockState
  update: (s: BlockState) => void
  restart: () => void
  position: PositionState
  mask: MaskState
  heads: HeadsState
}) {
  const [selected, inspect] = useState<number | null>(null)
  const { first, cause, mode = first ?? 2, step = 0, retry, decision, transfer } = state
  const r = blockRun(mode)
  const record = (
    <>
      {first !== undefined && (
        <details className="mission">
          <summary>블록 검증 기록 · 첫 버전 {variants[first][0]}</summary>
          <p>
            {state.consulted ? '이론 참고 · ' : ''}첫 결과 · {blockRun(first).hits}/3{' '}
            {cause !== undefined && ' / 원인 예상 · ' + forecasts[cause]}
          </p>
          {retry !== undefined && (
            <p>
              재도전 · {variants[retry]} · {blockRun(retry).hits}/3
            </p>
          )}
          {decision !== undefined && <p>판정 · {actions[decision]}</p>}
          <button onClick={restart}>Transformer 블록만 다시 시작</button>
        </details>
      )}
      <ChapterRecord position={position} mask={mask} heads={heads} />
    </>
  )
  if (stage === 1 || stage === 2)
    return (
      <>
        <Choices label="블록 버전" items={variants} value={mode} change={(i) => update({ mode: i })} />
        <Trace run={r} step={step} change={(i) => update({ step: i })} />
        {stage === 2 && (
          <div className="j-ide">
            <aside>
              <small>▾　MY-AI</small>
              <button aria-pressed="true" onClick={() => inspect(null)}>
                block.py<span className="j-role">정규화와 두 잔차 경로</span>
              </button>
            </aside>
            <section className="j-editor">
              <SourceFile
                file={blockFile(r)}
                selected={selected}
                inspect={inspect}
                highlighted={[6, 11, 14, 15]}
              />
              <section className="j-shell">
                <small>터미널 출력 예시 · 응답, 대기열, 관계</small>
                <code>$ python block.py</code>
                <div className="j-output" role="status">
                  {r.y.map(fmtBlock).join(', ')}
                </div>
              </section>
            </section>
          </div>
        )}
        {record}
      </>
    )
  const a = first === undefined ? undefined : blockRun(first)
  const b = retry === undefined ? undefined : blockRun(retry)
  return (
    <>
      <section className="j-surface bp-review">
        <small>사건 E · 09:00 운영팀 인수인계</small>
        <h2>다음 근무자에게 두 수치와 차이를 함께 전달하세요</h2>
        <div className="bp-row">
          응답 시간 <b>190ms · 기준 300ms 미만</b>
        </div>
        <div className="bp-row">
          대기열 사용률 <b>92% · 기준 80% 이상</b>
        </div>
        <p>
          요약에는 응답 190ms, 대기열 92%, 대기열만 기준 이상이라는 판단이 모두 필요합니다. 다섯 버전의 입력은
          같은 12토큰으로 가정합니다.
        </p>
        {stage === 0 ? (
          first === undefined ? (
            <>
              <p>먼저 한 버전의 요약을 확인하세요. 같은 원문을 쓰는 버전끼리 비교합니다.</p>
              <Choices
                label="첫 요약 버전"
                items={variants.map((v) => '버전 ' + v[0])}
                change={(i) => update({ first: i })}
              />
            </>
          ) : (
            <>
              <Summary mode={first} reveal={false} />
              <h2>원문과 비교해 결과가 나온 이유를 예상하세요</h2>
              <Choices
                label="원인 예상"
                items={forecasts}
                value={cause}
                change={(i) => update({ cause: i })}
              />
              {cause !== undefined && <p>다음 단계에서 첫 버전의 연결을 확인하고 다른 버전과 비교하세요.</p>}
            </>
          )
        ) : first === undefined || !a || cause === undefined ? (
          <a href="#lab/block">첫 요약부터 시작하기</a>
        ) : (
          <>
            <p>
              첫 예상 · {forecasts[cause]}　/　{first === cause ? '예상 일치' : '다시 확인'} ·{' '}
              {variants[first]}
            </p>
            <p>같은 입력과 같은 요약 기준에서 모델 버전만 선택하세요.</p>
            <Choices
              label="재도전 버전"
              items={variants}
              value={retry}
              change={(i) => update({ retry: i, decision: undefined, transfer: undefined })}
            />
            {retry !== undefined && b && (
              <>
                <div className="bp-compare tb-compare">
                  <Summary mode={first} reveal />
                  <Summary mode={retry} reveal />
                </div>
                <h2>
                  항목 보존 {a.hits === b.hits ? '유지' : b.hits > a.hits ? '개선' : '악화'} · {a.hits} →{' '}
                  {b.hits}건
                </h2>
                <p>입력량은 모두 같습니다. 같은 개수가 남아도 빠진 항목은 다를 수 있습니다.</p>
                <Choices
                  label="요약 판정"
                  items={actions}
                  value={decision}
                  change={(i) => update({ decision: i })}
                />
                {decision !== undefined && (
                  <>
                    <p>
                      {decision === 2
                        ? '원문과 두 기준을 함께 전달합니다.'
                        : (decision === 0 ? a : b).hits === 3
                          ? '이 메모의 세 조건을 충족합니다. 다른 사건에서도 따로 검증하세요.'
                          : '필수 항목이 빠졌습니다. 자동 인계에 쓰지 마세요.'}
                    </p>
                    <h2>새 업무 · 배포 공지 검수</h2>
                    <p>
                      원문은 “검색 API의 새 버전은 15시에 적용한다. 오류율이 2% 이상이면 이전 버전으로
                      되돌린다.”입니다. 요약은 “검색 API는 15시에 업데이트됩니다.”입니다.
                    </p>
                    <Choices
                      label="공지 판단"
                      items={[
                        '그대로 공지',
                        '오류율 2% 이상 복구 조건을 추가',
                        '자동 공지 보류 · 담당자 검토',
                      ]}
                      value={transfer}
                      change={(i) => update({ transfer: i })}
                    />
                    {transfer !== undefined && (
                      <div className="j-output">
                        {
                          [
                            '서비스와 시각은 맞지만 복구 기준이 빠졌습니다.',
                            '대상과 시각에 더해 복구 조건을 보존했습니다.',
                            '누락된 복구 조건을 표시해 원문과 함께 넘깁니다.',
                          ][transfer]
                        }{' '}
                        한 사건에서 잘 작동한 버전도 새 업무의 필수 조건을 빠뜨릴 수 있습니다.
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
      </section>
      {record}
    </>
  )
}
