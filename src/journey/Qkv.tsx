import { useState } from 'react'
import { LogRecord, type LogState } from './LogPractice'
import { initialRows, logs, inspectLog } from './rnnData'
import { project, qkvFile } from './qkvData'
import { SourceFile } from './SourceFile'
import './backprop.css'

export type QState = {
  consulted?: boolean
  first?: number
  guess?: number
  topic?: number
  negative?: boolean
  fault?: number
  retry?: number
  decision?: number
  transfer?: number
}
const questions = ['최초 원인은?', '최종 증상은?']
const guesses = ['질문이 증상을 가리킨다', '원인 행이 빠졌다', '원인 행과 질문이 맞는다']
const decisions = ['첫 질문 유지', '새 질문 채택', '자동 보고 보류 · 원문 인계']
function Choices({
  label,
  items,
  value,
  change,
}: {
  label: string
  items: string[]
  value?: number
  change: (i: number) => void
}) {
  return (
    <div className="j-choices" role="group" aria-label={label}>
      {items.map((item, i) => (
        <button key={item} aria-pressed={i === value} onClick={() => change(i)}>
          {item}
        </button>
      ))}
    </div>
  )
}
export default function Qkv({
  stage,
  state,
  update,
  log,
  restart,
  reset,
}: {
  stage: number
  state: QState
  update: (s: QState) => void
  log: LogState
  restart: () => void
  reset: () => void
}) {
  const [selected, inspect] = useState<number | null>(null)
  const { first, guess, topic = 0, negative = true, fault = 0, retry, decision, transfer } = state
  const ids = log.retry ?? initialRows[log.first ?? 3]
  const { tokens } = inspectLog(ids)
  const run = project(topic, negative, fault)
  const { names, x, q, k, v, best, scores, value, result } = run
  const hit = (i: number) => ids.includes(i === 0 ? 0 : 5)
  const answer = (i: number) => (hit(i) ? logs[i === 0 ? 0 : 5] : '일치하는 근거 없음 · 보류')
  const expected = !ids.includes(0) ? 1 : first === 1 ? 0 : 2
  const record = (
    <>
      {first !== undefined && (
        <details className="mission">
          <summary>질문 기록 · {questions[first]}</summary>
          <p>
            {state.consulted ? '이론 참고 · ' : ''}첫 결과 · {answer(first)}
          </p>
          {guess !== undefined && <p>원인 예상 · {guesses[guess]}</p>}
          {retry !== undefined && (
            <p>
              재도전 · {questions[retry]} → {answer(retry)}
            </p>
          )}
          <button onClick={restart}>Q·K·V만 다시 시작</button>
        </details>
      )}
      <LogRecord state={log} reset={reset} />
    </>
  )
  if (stage === 0 || stage === 3)
    return (
      <>
        <section className="j-surface bp-review">
          <small>
            장애 보고　/　
            {log.retry ? 'RNN 재도전' : log.first !== undefined ? 'RNN 첫 선택' : '기준 예시 · 1행과 6행'} ·
            로그 {tokens} / 12토큰
          </small>
          <h2>최초 원인을 한 행으로 인용하세요</h2>
          <p>
            가상 사건의 조사 기록에서 1행은 원인, 6행은 증상으로 확인됐습니다. 같은 발췌에서 질문만 바꿉니다.
            질문은 예산에서 제외합니다. 질문이 원인과 증상 중 어느 쪽을 가리킬지 먼저 예상하세요.
          </p>
          {ids.map((i) => (
            <div key={i} className="bp-row">
              {i + 1}행 <b>{logs[i]}</b>
            </div>
          ))}
          {first !== undefined && (
            <p>
              {state.consulted && '이론 참고 · '}첫 질문 · {questions[first]} → {answer(first)}
            </p>
          )}
          {stage === 0 ? (
            <>
              {first === undefined ? (
                <Choices label="첫 질문" items={questions} change={(i) => update({ first: i })} />
              ) : (
                <>
                  <h2>이 결과가 나온 이유는 무엇일까요?</h2>
                  <Choices
                    label="원인 예상"
                    items={guesses}
                    value={guess}
                    change={(i) => update({ guess: i })}
                  />
                  {guess !== undefined && (
                    <p>메모장의 질문과 근거를 각각 숫자로 바꿔 이 예상을 검토합니다.</p>
                  )}
                </>
              )}
            </>
          ) : first === undefined || guess === undefined ? (
            <a href="#lab/qkv">장애 보고 첫 질문 고르기</a>
          ) : (
            <>
              <p>
                원인 예상 · {guesses[guess]}　/　여기서는 원인과 증상의 키가 정확하고 일치한 행만 반환합니다.
              </p>
              <Choices
                label="재도전 질문"
                items={questions}
                value={retry}
                change={(i) => update({ retry: i, decision: undefined, transfer: undefined })}
              />
              {retry !== undefined && (
                <div aria-live="polite">
                  <p>
                    재도전 · {questions[retry]} → {answer(retry)}
                  </p>
                  <div className="j-output">
                    원인 회수 {first === retry || !ids.includes(0) ? '유지' : retry === 0 ? '개선' : '악화'} ·{' '}
                    {Number(first === 0 && hit(first))} → {Number(retry === 0 && hit(retry))}건
                  </div>
                  <p>
                    {guess === expected ? '예상 일치' : '예상과 다릅니다'} · {guesses[expected]}.{' '}
                    {ids.includes(0)
                      ? '증상만 맞히면 원인 보고에는 실패합니다.'
                      : '질문을 바꿔도 빠진 1행은 복구할 수 없습니다.'}{' '}
                    {tokens > 12 && '예산도 초과했습니다.'}
                  </p>
                  <Choices
                    label="보고 방식"
                    items={decisions}
                    value={decision}
                    change={(i) => update({ decision: i })}
                  />
                  {decision !== undefined && (
                    <>
                      <p>
                        {decision === 2
                          ? '원문과 조사 기록을 함께 전달하세요.'
                          : tokens <= 12 && ids.includes(0) && (decision === 0 ? first : retry) === 0
                            ? '원인 인용과 예산을 충족합니다.'
                            : '원인 또는 예산 조건 미달입니다. 자동 보고를 멈추세요.'}
                      </p>
                      <h2>새 업무 · 배포 시각을 확인하세요</h2>
                      <p>가상 변경 기록　/　A 빌드 완료 14시　·　B 배포 승인 15시</p>
                      <Choices
                        label="배포 시각 판정"
                        items={['14시 인용', '15시 인용', '실제 배포 기록 요청']}
                        value={transfer}
                        change={(i) => update({ transfer: i })}
                      />
                      {transfer !== undefined && (
                        <p>
                          {transfer === 2 ? '인계가 적절합니다.' : '시각을 단정하지 마세요.'} 빌드와 승인 모두
                          배포 실행의 근거가 아닙니다.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
        {record}
      </>
    )
  return (
    <>
      <Choices label="질문" items={names.slice(0, 2)} value={topic} change={(i) => update({ topic: i })} />
      <Choices
        label="메모"
        items={['증빙 있음', '증빙 없음']}
        value={Number(negative)}
        change={(i) => update({ negative: !!i })}
      />
      <Choices
        label="투영 설정"
        items={['정상 투영', 'K 두 열 교환', 'V 연결 제거']}
        value={fault}
        change={(i) => update({ fault: i })}
      />
      <section className="j-surface bp-review" aria-live="polite">
        <small>결재 메모　/　{names[2]} · 저장 완료</small>
        <h2>
          {names[topic]}　Q = [{q[topic].join(', ')}]
        </h2>
        <p>
          입력 X의 다섯 칸은 질문 두 칸, 근거 두 칸, 값 한 칸입니다. 각 쌍은 증빙과 저장 순입니다. 값은
          있음·완료가 +1, 없음이 −1입니다.
        </p>
        <div className="bp-row">
          질문 X = [{x[topic].join(', ')}] <b>Q = [{q[topic].join(', ')}]</b>
        </div>
        <p>질문 Q와 근거의 표지 K를 같은 자리끼리 곱하고 더합니다. 점수가 높은 행에서 값 V를 읽습니다.</p>
        <div className="bp-compare">
          {[2, 3].map((i) => (
            <article className="j-surface" key={i}>
              <small>
                {best === i ? '선택한 근거' : '다른 후보'} · X = [{x[i].join(', ')}]
              </small>
              <h2>{names[i]}</h2>
              <div className="bp-row">
                K = [{k[i].join(', ')}]<b>V = {v[i]}</b>
              </div>
              <p>
                {q[topic].map((n, j) => n + ' × ' + k[i][j]).join(' + ')} = <b>{scores[i - 2]}점</b>
              </p>
            </article>
          ))}
        </div>
        <div className="j-output">
          {names[best]} · V = {value} · {result}
        </div>
        <p>
          내적이 큰 한 행만 읽는 예제입니다. K를 바꾸면 선택한 행이, V를 끊으면 같은 행에서 읽은 값이 어떻게
          달라지는지 확인하세요.
        </p>
      </section>
      {stage === 2 && (
        <div className="j-ide">
          <aside>
            <small>▾　MY-AI</small>
            <button aria-pressed="true" onClick={() => inspect(null)}>
              qkv.py<span className="j-role">질문과 근거의 투영</span>
            </button>
          </aside>
          <section className="j-editor">
            <SourceFile
              file={qkvFile(run, topic)}
              selected={selected}
              inspect={inspect}
              highlighted={[3, 4, 5, 6, 7, 8]}
            />
            <section className="j-shell">
              <small>터미널 출력 예시 · 행 인덱스와 값</small>
              <code>$ python qkv.py</code>
              <div className="j-output" role="status">
                {best} {value}
              </div>
            </section>
          </section>
        </div>
      )}
      {record}
    </>
  )
}
