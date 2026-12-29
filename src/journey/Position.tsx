import { useState } from 'react'
import { Choices } from './Choices'
import { SourceFile } from './SourceFile'
import type { MaskState } from './Mask'
import type { HeadsState } from './Heads'
import { bundles, decisions, evaluate } from './maskData'
import { prompts, evidence } from './headsData'
import {
  assess,
  formats,
  methods,
  observations,
  positionRun,
  positionFile,
  fmtPos as f,
  vector,
} from './positionData'
import './backprop.css'
import './position.css'

export type PositionState = {
  first?: number
  cause?: number
  consulted?: boolean
  method?: number
  shift?: number
  reverse?: number
  retry?: number
  decision?: number
  transfer?: number
}
const guesses = [
  '도착 순서를 측정 순서로 읽었다',
  '두 측정 시각과 순서를 보존했다',
  '시각을 빼서 순서를 검증할 수 없다',
  '비교할 이전 값이 없다',
]
const actions = ['첫 메모 유지', '새 메모 채택', '자동 판단 보류 · 원문 인계']
function Answer({ choice, title, score }: { choice: number; title: string; score?: boolean }) {
  const a = assess(choice)
  return (
    <article className="j-surface">
      <small>
        {title} · {formats[choice]} · {a.tokens}토큰
      </small>
      <p>{a.rows.map((r) => (a.stamped ? r.time + ' ' : '') + r.value + '%').join(' → ')}</p>
      <h2>
        최신 {a.latest.value}% · {a.direction}
      </h2>
      {score && (
        <>
          <strong>검증 통과 {a.hits}/2</strong>
          <p>{a.reason}</p>
        </>
      )}
    </article>
  )
}
function Arrow({ v }: { v: number[] }) {
  const angle = (Math.atan2(v[1], v[0]) * 180) / Math.PI
  const len = Math.hypot(...v) * 32
  return (
    <svg viewBox="-78 -78 156 156" aria-hidden="true">
      <circle r="32" />
      <circle r="64" />
      <path d="M-74 0H74 M0 -74V74" />
      <g transform={'rotate(' + -angle + ')'}>
        <path d={'M0 0H' + len} />
        <path d={'M' + (len - 8) + ' -5L' + len + ' 0l-8 5'} />
      </g>
    </svg>
  )
}
function Diagram({
  run,
  other,
}: {
  run: ReturnType<typeof positionRun>
  other: ReturnType<typeof positionRun>
}) {
  const { rows, pos, vecs, weights, dots, result, mode } = run
  return (
    <section className="j-surface bp-review" aria-live="polite">
      <small>대기열 헤드　/　첫 두 행만 참조 · 질문은 마지막 위치</small>
      <h2>마지막에 넣은 값이 가장 최근 값일까요?</h2>
      <p>
        두 기록의 기본 키와 질문은 모두 [1, 0]입니다. 차이를 만드는 것은 위치입니다. 대기열 80% 이상은 값 +1,
        미만은 −1로 읽습니다.
      </p>
      <div className="pos-map">
        {pos.map((p, i) => (
          <article key={i}>
            <small>
              {i === 2 ? '질문 Q' : '키 K' + (i + 1)}　/　위치 {p}
            </small>
            <h3>{i === 2 ? '지금 상태는?' : rows[i].time + ' · ' + rows[i].value + '%'}</h3>
            <Arrow v={vecs[i]} />
            <code>{vector(vecs[i])}</code>
            <p>
              {mode === 1
                ? '첫 좌표 +' + p / 4
                : mode === 2 || (mode === 3 && i === 2)
                  ? '회전 ' + p * 60 + '°'
                  : '변환 없음'}
            </p>
          </article>
        ))}
      </div>
      <div className="bp-row">
        현재 위치의 내적 <b>{vector(dots)}</b>
      </div>
      <div className="bp-row">
        전체를 {pos[0] === 0 ? '두 칸 뒤로' : '두 칸 앞으로'} 옮긴 내적 <b>{vector(other.dots)}</b>
      </div>
      <div className="bp-row">
        현재 가중치 · 앞 / 뒤 <b>{vector(weights)}</b>
      </div>
      <details className="pos-math">
        <summary>현재 벡터로 계산 과정 보기</summary>
        {rows.map((r, i) => (
          <p key={r.id}>
            Q · K{i + 1} = {run.q.map((q, j) => '(' + f(q) + ') × (' + f(vecs[i][j]) + ')').join(' + ')} ≈{' '}
            {f(dots[i])}
          </p>
        ))}
        <p>두 내적을 √2로 나눈 뒤 Softmax를 적용합니다.</p>
        <p>
          가중합 = {weights.map((w, i) => f(w) + ' × (' + run.values[i] + ')').join(' + ')} ≈ {f(result)}
        </p>
        <small>표시는 소수점 넷째 자리까지 반올림합니다. 실제 계산에는 반올림 전 값을 씁니다.</small>
      </details>
      <div className="j-output">
        가중합 {f(result)} · {result === 0 ? '판단 보류' : result > 0 ? '기준 이상' : '기준 미만'}
      </div>
      <p>
        {
          [
            '같은 키를 같은 비중으로 읽습니다. 기록을 뒤집어도 두 값이 상쇄됩니다.',
            '첫 좌표에 위치 번호의 1/4을 더했습니다. 같은 간격도 시작 번호에 따라 내적이 달라집니다.',
            '한 칸에 60도씩 Q와 K를 함께 회전했습니다. 시작 번호를 옮겨도 각도 차와 내적은 같습니다.',
            'Q만 회전하면 두 키의 방향이 같아서 두 기록을 구분할 수 없습니다.',
          ][mode]
        }
      </p>
      <p>
        {rows[1].id === 'A'
          ? '뒤에 놓인 A는 더 오래된 기록입니다. 위치 번호만으로 측정 시각을 복원할 수 없습니다.'
          : '원문에서 최신 기록은 B의 92%입니다. 이 예제에서 뒤쪽에 더 큰 가중치가 붙는지 확인하세요.'}
      </p>
    </section>
  )
}
export function IncidentRecord({ mask, heads }: { mask: MaskState; heads: HeadsState }) {
  return (
    <details className="mission">
      <summary>사건 E · 앞선 평가와 근거 기록</summary>
      {mask.first !== undefined && (
        <p>
          첫 평가 · {bundles[mask.first]} · {evaluate(mask.first).hits}/4건{' '}
          {mask.initialDecision !== undefined && decisions[mask.initialDecision]}
        </p>
      )}
      {mask.retry !== undefined && (
        <p>
          재평가 · {bundles[mask.retry]} · {evaluate(mask.retry).hits}/4건{' '}
          {mask.decision !== undefined && decisions[mask.decision]}
        </p>
      )}
      <a href="#lab/mask">인과 마스크 실습 보기</a>
      {heads.first !== undefined && (
        <p>
          첫 요청 · {prompts[heads.first]} · {evidence[heads.first].answer}
        </p>
      )}
      {heads.retry !== undefined && (
        <p>
          재도전 · {prompts[heads.retry]} · {evidence[heads.retry].answer}
        </p>
      )}
      <a href="#lab/heads">멀티 헤드 실습 보기</a>
    </details>
  )
}
export default function Position({
  state,
  update,
  stage,
  mask,
  heads,
  restart,
}: {
  state: PositionState
  update: (s: PositionState) => void
  stage: number
  mask: MaskState
  heads: HeadsState
  restart: () => void
}) {
  const [selected, inspect] = useState<number | null>(null)
  const { first, cause, method = 0, shift = 0, reverse = 0, retry, decision, transfer } = state
  const run = positionRun(method, !!shift, !!reverse)
  const record = (
    <>
      {first !== undefined && (
        <details className="mission">
          <summary>순서 검증 기록 · {formats[first]}</summary>
          <p>
            {state.consulted ? '이론 참고 · ' : ''}첫 시도 · {assess(first).hits}/2
          </p>
          {cause !== undefined && <p>원인 예상 · {guesses[cause]}</p>}
          {retry !== undefined && (
            <p>
              재도전 · {formats[retry]} · {assess(retry).hits}/2
            </p>
          )}
          {decision !== undefined && <p>판정 · {actions[decision]}</p>}
          <button onClick={restart}>위치 정보만 다시 시작</button>
        </details>
      )}
      <IncidentRecord mask={mask} heads={heads} />
    </>
  )
  if (stage === 1 || stage === 2)
    return (
      <>
        <Choices label="위치 처리" items={methods} value={method} change={(i) => update({ method: i })} />
        <Choices
          label="위치 번호"
          items={['위치 0부터', '두 칸 이동']}
          value={shift}
          change={(i) => update({ shift: i })}
        />
        <Choices
          label="기록 순서"
          items={['측정 순서', '순서 뒤집기']}
          value={reverse}
          change={(i) => update({ reverse: i })}
        />
        <Diagram run={run} other={positionRun(method, !shift, !!reverse)} />
        {stage === 2 && (
          <div className="j-ide">
            <aside>
              <small>▾　MY-AI</small>
              <button aria-pressed="true" onClick={() => inspect(null)}>
                position.py<span className="j-role">위치 신호와 회전</span>
              </button>
            </aside>
            <section className="j-editor">
              <SourceFile
                file={positionFile(run)}
                selected={selected}
                inspect={inspect}
                highlighted={[6, 10, 11, 12]}
              />
              <section className="j-shell">
                <small>터미널 출력 예시 · 대기열 상태 신호</small>
                <code>$ python position.py</code>
                <div className="j-output" role="status">
                  {f(run.result)}
                </div>
              </section>
            </section>
          </div>
        )}
        {record}
      </>
    )
  const a = first !== undefined ? assess(first) : undefined,
    b = retry !== undefined ? assess(retry) : undefined
  return (
    <>
      <section className="j-surface bp-review">
        <small>사건 E · 두 측정값으로 운영 메모 작성 · 입력 8토큰 이내</small>
        <h2>09:00의 대기열은 몇 퍼센트이고 어느 방향으로 변했나요?</h2>
        <p>
          앞 실습에서 확인한 92%에 이전 측정값을 추가했습니다. 두 기록 모두 09:00까지 도착했지만 전송 지연으로
          순서가 뒤바뀌었습니다.
        </p>
        {[observations[1], observations[0]].map((r) => (
          <div key={r.id} className="bp-row">
            도착 {r.arrival}번째 · {r.id}
            <b>
              측정 {r.time} · {r.value}%
            </b>
          </div>
        ))}
        <p>
          가상 도우미는 입력의 마지막 값을 최신으로 보고 앞뒤를 비교합니다. 최신 값과 변화 방향을 각각 측정
          시각으로 검증합니다. 토큰 수는 교육용 가정입니다.
        </p>
        {stage === 0 ? (
          first === undefined ? (
            <Choices label="첫 입력" items={formats} change={(i) => update({ first: i })} />
          ) : (
            <>
              <Answer title="첫 메모" choice={first} />
              <h2>이 결과가 나온 이유를 예상하세요</h2>
              <Choices label="원인 예상" items={guesses} value={cause} change={(i) => update({ cause: i })} />
              {cause !== undefined && <p>기록 순서와 위치 번호를 따로 바꿔 두 효과를 확인하세요.</p>}
            </>
          )
        ) : first === undefined || cause === undefined || !a ? (
          <a href="#lab/position">첫 운영 메모부터 시작하기</a>
        ) : (
          <>
            <p>
              첫 예상 · {guesses[cause]}　/　{cause === first ? '예상 일치' : '다시 확인'} · {a.reason}
            </p>
            <p>도우미는 그대로입니다. 개발 화면에서 바꾼 계산과 분리해 입력 순서와 발췌만 다시 선택합니다.</p>
            <Choices
              label="재도전 입력"
              items={formats}
              value={retry}
              change={(i) => update({ retry: i, decision: undefined, transfer: undefined })}
            />
            {retry !== undefined && b && (
              <>
                <div className="bp-compare pos-compare">
                  <Answer title="첫 메모" choice={first} score />
                  <Answer title="재도전" choice={retry} score />
                </div>
                <h2>
                  검증 결과 {b.hits === a.hits ? '유지' : b.hits > a.hits ? '개선' : '악화'} · {a.hits} →{' '}
                  {b.hits}건
                </h2>
                <Choices
                  label="운영 판단"
                  items={actions}
                  value={decision}
                  change={(i) => update({ decision: i })}
                />
                {decision !== undefined && (
                  <>
                    <p>
                      {decision === 2
                        ? '원문 두 행을 운영자에게 전달합니다.'
                        : (decision === 0 ? a : b).pass
                          ? '두 조건과 예산을 충족합니다. 42%에서 92%로 50%p 상승했습니다.'
                          : '근거가 부족하거나 순서가 잘못됐습니다. 자동 사용을 보류하세요.'}
                    </p>
                    <h2>새 업무 · 배포 상태 확인</h2>
                    <p>
                      같은 서비스에서 14:05에 이전 버전으로 복구한 기록이 먼저 도착했고, 14:00에 새 버전을
                      배포한 기록이 나중에 도착했습니다. 14:06에 두 기록을 모두 받았습니다.
                    </p>
                    <Choices
                      label="버전 판단"
                      items={[
                        '마지막 도착 기준 · 새 버전',
                        '실행 시각 기준 · 이전 버전',
                        '자동 안내 보류 · 배포 담당자 확인',
                      ]}
                      value={transfer}
                      change={(i) => update({ transfer: i })}
                    />
                    {transfer !== undefined && (
                      <div className="j-output">
                        {
                          [
                            '늦게 도착한 배포 기록이 더 오래됐습니다.',
                            '실행 순서를 정확히 복원했습니다.',
                            '실제 배포 상태를 담당자에게 확인합니다.',
                          ][transfer]
                        }{' '}
                        기록상 마지막 동작은 14:05 복구입니다.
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
