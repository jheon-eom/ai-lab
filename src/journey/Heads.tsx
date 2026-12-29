import { useState } from 'react'
import { Choices } from './Choices'
import { SourceFile } from './SourceFile'
import type { MaskState } from './Mask'
import { bundles, decisions, evaluate } from './maskData'
import { headsRun, headsFile, pair, fmtHead, labels, prompts, evidence, incident } from './headsData'
import './backprop.css'
import './heads.css'

export type HeadsState = {
  first?: number
  cause?: number
  consulted?: boolean
  low?: number
  mode?: number
  index?: number
  retry?: number
  decision?: number
  transfer?: number
}
const causes = [
  '질문에서 한 지표를 빠뜨렸다',
  '두 근거와 시점이 맞았다',
  '예측 뒤의 보고를 사용했다',
  '출처가 없고 수치가 바뀌었다',
]
function canUse(choice: number) {
  const { hits, tokens } = evidence[choice]
  return hits === 2 && tokens <= 8
}
const actions = ['첫 답변 채택', '재도전 답변 채택', '자동 판단 중단 · 원문 인계']
const signal = (n: number) => (n === 0 ? '보류' : n > 0 ? '기준 이상' : '기준 미만')
function Answer({ choice, title, score }: { choice: number; title: string; score: boolean }) {
  const x = evidence[choice]
  return (
    <article className="j-surface">
      <small>
        {title} · 입력 {x.tokens}토큰
      </small>
      <h2>{prompts[choice]}</h2>
      <p>{x.answer}</p>
      {score && (
        <>
          <strong>유효 인용 {x.hits}/2</strong>
          <p>{x.reason}</p>
        </>
      )}
    </article>
  )
}
export default function Heads({
  stage,
  state,
  update,
  mask,
  restart,
}: {
  stage: number
  state: HeadsState
  update: (s: HeadsState) => void
  mask: MaskState
  restart: () => void
}) {
  const [selected, inspect] = useState<number | null>(null)
  const { first, cause, low = 0, mode = 0, index = 0, retry, decision, transfer } = state
  const r = headsRun(!!low, mode)
  const record = (
    <>
      {first !== undefined && (
        <details className="mission">
          <summary>근거 확인 기록 · {prompts[first]}</summary>
          <p>
            {state.consulted ? '이론 참고 · ' : ''}첫 답변 · {evidence[first].answer}
          </p>
          {cause !== undefined && <p>원인 예상 · {causes[cause]}</p>}
          {retry !== undefined && <p>재도전 · {evidence[retry].answer}</p>}
          {decision !== undefined && <p>판정 · {actions[decision]}</p>}
          <button onClick={restart}>멀티 헤드만 다시 시작</button>
        </details>
      )}
      {mask.first !== undefined ? (
        <details className="mission">
          <summary>인과 마스크 기록 · {bundles[mask.first]}</summary>
          <p>
            첫 평가 {evaluate(mask.first).hits}/4건 ·{' '}
            {mask.initialDecision !== undefined && decisions[mask.initialDecision]}
          </p>
          {mask.retry !== undefined && (
            <p>
              재도전 · {bundles[mask.retry]} · {evaluate(mask.retry).hits}/4건 ·{' '}
              {mask.decision !== undefined && decisions[mask.decision]}
            </p>
          )}
          <a href="#lab/mask-check">배포 판단과 사건 E 다시 보기</a>
        </details>
      ) : (
        <a href="#lab/mask">인과 마스크 첫 평가부터 시작하기</a>
      )}
    </>
  )
  if (stage === 0 || stage === 3)
    return (
      <>
        <section className="j-surface bp-review">
          <small>사건 {incident.id}　/　09:00 운영 메모 · 입력 예산 8토큰</small>
          <h2>응답 시간과 대기열이 각각 기준을 넘었나요?</h2>
          <p>
            {mask.decision === undefined
              ? '앞 실습에서 지표 하나만 보고 놓친 사건입니다.'
              : '앞 실습의 선택 · ' + decisions[mask.decision] + '.'}{' '}
            당시 수집한 대기열 기록을 추가했습니다. 09:00까지 공개된 두 수치와 행 번호를 함께 인용하세요.
          </p>
          <div className="bp-row">
            A　09:00 응답 시간 <b>{incident.latency}ms / 기준 300ms</b>
          </div>
          <div className="bp-row">
            B　09:00 대기열 사용률 <b>92% / 기준 80%</b>
          </div>
          <div className="bp-row">
            C　09:10 사후 보고 <b>09:05 지연 발생</b>
          </div>
          <p>
            입력량은 요청과 발췌를 합친 실습용 가정입니다. 원문과 값, 단위, 행 번호가 모두 맞아야 한 건으로
            셉니다.
          </p>
          {stage === 0 ? (
            first === undefined ? (
              <Choices label="첫 요청" items={prompts} change={(i) => update({ first: i })} />
            ) : (
              <>
                <Answer title="첫 답변" choice={first} score={false} />
                <h2>원문과 대조하면 어떤 점이 보이나요?</h2>
                <Choices
                  label="원인 예상"
                  items={causes}
                  value={cause}
                  change={(i) => update({ cause: i })}
                />
                {cause !== undefined && <p>두 단서를 따로 읽고 다시 합치는 과정을 메모장에서 확인하세요.</p>}
              </>
            )
          ) : first === undefined || cause === undefined ? (
            <a href="#lab/heads">첫 요청부터 시작하기</a>
          ) : (
            <>
              <p>
                원인 예상 · {causes[cause]}　/　{cause === first ? '예상 일치' : '다시 확인'} ·{' '}
                {evidence[first].reason}
              </p>
              <p>
                대기열을 원래 값인 92%로 되돌렸습니다. 첫 요청과 같은 도우미를 씁니다. 요청과 발췌만 다시
                고르세요.
              </p>
              <Choices
                label="재도전 요청"
                items={prompts}
                value={retry}
                change={(i) => update({ retry: i, decision: undefined, transfer: undefined })}
              />
              {retry !== undefined && (
                <>
                  <div className="bp-compare mh-compare">
                    <Answer title="첫 답변" choice={first} score />
                    <Answer title="재도전" choice={retry} score />
                  </div>
                  <h2>
                    근거 인용{' '}
                    {evidence[retry].hits === evidence[first].hits
                      ? '유지'
                      : evidence[retry].hits > evidence[first].hits
                        ? '개선'
                        : '악화'}{' '}
                    · {evidence[first].hits} → {evidence[retry].hits}건
                  </h2>
                  <Choices
                    label="운영 메모 결정"
                    items={actions}
                    value={decision}
                    change={(i) => update({ decision: i })}
                  />
                  {decision !== undefined && (
                    <>
                      <p>
                        {decision === 2
                          ? '자동 판단을 멈추고 A와 B를 표시해 인계합니다.'
                          : canUse(decision === 0 ? first : retry)
                            ? '두 인용과 예산을 충족합니다. 대기열만 기준 이상입니다.'
                            : '근거 또는 예산이 기준 미달입니다. 자동 사용을 보류하세요.'}{' '}
                        이 한 건으로 장애 예측 성능을 확정할 수 없습니다.
                      </p>
                      <h2>새 업무 · 반품 신청 검토</h2>
                      <p>
                        가상 규정은 수령 7일 이내이면서 미개봉인 경우만 반품을 허용합니다. D는 수령 3일째라는
                        배송 기록이고 E는 ‘개봉 여부 미확인’이라는 상담 기록입니다.
                      </p>
                      <Choices
                        label="반품 판단"
                        items={[
                          'D만 인용해 승인',
                          'E를 개봉으로 보고 거절',
                          'D와 E를 인용하고 개봉 여부 확인',
                        ]}
                        value={transfer}
                        change={(i) => update({ transfer: i })}
                      />
                      {transfer !== undefined && (
                        <div className="j-output">
                          {transfer === 2 ? '두 기록을 대조하고 판단을 보류했습니다.' : '근거가 부족합니다.'}{' '}
                          기간은 충족하지만 미확인은 개봉이나 미개봉을 뜻하지 않습니다.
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
  return (
    <>
      <Choices
        label="대기열 기록"
        items={['원문 92%', '비교용 42%']}
        value={low}
        change={(i) => update({ low: i })}
      />
      <Choices
        label="연결 방식"
        items={['두 헤드 연결', '첫 헤드 복제', '두 번째 출력 차단']}
        value={mode}
        change={(i) => update({ mode: i })}
      />
      <section className="j-surface bp-review">
        <small>09:00 질문 · 응답 190ms / 대기열 {low ? '42' : '92'}%</small>
        <h2>각 헤드는 어느 행을 읽었나요?</h2>
        <p>
          한 질문에서 투영한 두 좌표를 한 칸씩 나눕니다. 각 헤드는 네 행의 가중치를 따로 계산합니다. 인과
          마스크로 뒤에 있는 사후 보고를 가립니다.
        </p>
        <p>값은 기준 미만 −1, 이상 +1, 관련 없음 0입니다. 막대는 가중치, 오른쪽은 가중치 × 값입니다.</p>
        <div className="bp-compare mh-compare" aria-live="polite">
          {r.heads.map((h, i) => (
            <article key={i} className="j-surface">
              <small>
                헤드 {i + 1} · {labels[h.col]} 열
              </small>
              <h2>가중합 {fmtHead(h.out)}</h2>
              {labels.map((l, j) => (
                <div key={l} className="mh-weight">
                  <span>{l}</span>
                  <span className="mh-track">
                    <i style={{ width: h.weights[j] * 100 + '%' }} />
                  </span>
                  <span>
                    {h.weights[j].toFixed(3)} × {h.values[j]}
                  </span>
                </div>
              ))}
              <p>점수　{h.scores.slice(0, 3).join(' · ')} · −∞</p>
            </article>
          ))}
        </div>
        <div className="bp-row">
          두 결과 이어 붙이기 <b>{pair(r.joined)}</b>
        </div>
        <div className="bp-row">
          출력 행렬 적용 <b>{pair(r.result)}</b>
        </div>
        <details className="mh-formula">
          <summary>두 출력이 만들어진 계산 보기</summary>
          {r.result.map((value, j) => (
            <p key={j}>
              {labels[j]} · {r.joined.map((n, i) => '(' + fmtHead(n) + ') × ' + r.wo[i][j]).join(' + ')} ≈{' '}
              {fmtHead(value)}
            </p>
          ))}
          <small>반올림 전 값으로 계산합니다. 양수는 기준 이상, 음수는 미만, 0은 보류입니다.</small>
        </details>
        <div className="j-output" role="status">
          응답 {signal(r.result[0])} · 대기열 {signal(r.result[1])}
        </div>
        <p>
          {mode === 1
            ? '두 헤드가 응답만 읽습니다. 대기열을 바꿔도 결과가 같아 올바른 인용으로 볼 수 없습니다.'
            : mode === 2
              ? '헤드 2는 계산했지만 출력 행렬에서 그 기여를 지웠습니다. 0은 판단 보류입니다.'
              : '각 신호에 다른 신호의 25%를 더합니다. 대기열만 바꿔 어떤 헤드의 가중합이 달라지는지 확인하세요.'}
        </p>
      </section>
      {stage === 2 && (
        <>
          <Choices
            label="해설할 헤드"
            items={['헤드 1 해설', '헤드 2 해설']}
            value={index}
            change={(i) => update({ index: i })}
          />
          <div className="j-ide">
            <aside>
              <small>▾　MY-AI</small>
              <button aria-pressed="true" onClick={() => inspect(null)}>
                heads.py<span className="j-role">헤드 분리와 출력 결합</span>
              </button>
            </aside>
            <section className="j-editor">
              <SourceFile
                file={headsFile(r, index)}
                selected={selected}
                inspect={inspect}
                highlighted={[5, 12, 13, 14]}
              />
              <section className="j-shell">
                <small>터미널 출력 예시 · 응답과 대기열 신호</small>
                <code>$ python heads.py</code>
                <div className="j-output" role="status">
                  {pair(r.result)}
                </div>
              </section>
            </section>
          </div>
        </>
      )}
      {record}
    </>
  )
}
