import { useState } from 'react'
import type { QState } from './Qkv'
import { questions } from './qkvData'
import { Choices } from './Choices'
import './backprop.css'
import { LogRecord, type LogState } from './LogPractice'
import { initialRows, logs } from './rnnData'
import { SourceFile } from './SourceFile'
import { attention, attentionFile, fmt, report } from './attentionData'
import './attention.css'

export type AttentionState = {
  first?: number[]
  cause?: number
  consulted?: boolean
  noise?: number
  sign?: number
  mode?: number
  draft?: number[]
  retry?: number[]
  decision?: number
  transfer?: number
}
const causes = ['근거 행 자체가 빠졌다', '다른 행에 가중치가 나뉘었다', '필요한 두 행을 모두 인용했다']
const choices = ['첫 발췌 유지', '새 발췌 채택', '자동 보고 중단 · 조사자 인계']
function Result({ ids, title }: { ids: number[]; title: string }) {
  const r = report(ids)
  return (
    <article className="j-surface">
      <small>
        {title} · {ids.map((i) => i + 1).join('·')}행
      </small>
      <h2>
        인용 {r.hits}/2 · {r.tokens}토큰
      </h2>
      {r.targets.map((t, i) => (
        <p key={i}>
          {i ? '증상 6행' : '원인 1행'} ·{' '}
          {!t.present ? '입력 누락' : fmt(t.mass) + (t.quoted ? ' 인용' : ' 기준 미달')}
        </p>
      ))}
      <strong>{r.pass ? '두 근거와 예산 충족' : r.tokens > 12 ? '입력 예산 초과' : '근거 부족'}</strong>
    </article>
  )
}
export default function Attention({
  state,
  update,
  stage,
  log,
  query,
  reset,
  restart,
}: {
  state: AttentionState
  update: (s: AttentionState) => void
  stage: number
  log: LogState
  query: QState
  reset: () => void
  restart: () => void
}) {
  const [selected, inspect] = useState<number | null>(null)
  const { first, cause, noise = 0, sign = 0, mode = 0, retry, decision, transfer } = state
  const prev = log.retry ?? initialRows[log.first ?? 3]
  const draft = state.draft ?? first ?? prev
  const r = attention(!!noise, !sign, mode)
  const before = first && report(first),
    after = retry && report(retry)
  const expected = before?.targets.some((t) => !t.present) ? 0 : before?.hits === 2 ? 2 : 1
  const record = (
    <>
      {first && (
        <details className="mission">
          <summary>가중합 실습 기록 · {first.map((i) => i + 1).join('·')}행</summary>
          <p>
            {state.consulted ? '이론 참고 · ' : ''}
            {cause === undefined ? '첫 발췌' : causes[cause]}
          </p>
          <Result ids={first} title="첫 발췌" />
          <button onClick={restart}>Self-Attention만 다시 시작</button>
        </details>
      )}
      {query.first !== undefined && (
        <details className="mission">
          <summary>Q·K·V 질문 기록 · {questions[query.first]}</summary>
          <p>
            첫 질문 · {questions[query.first]}{' '}
            {query.retry !== undefined && ' → 재도전 · ' + questions[query.retry]}
          </p>
          <a href="#lab/qkv-check">질문별 결과 보기</a>
        </details>
      )}
      <LogRecord state={log} reset={reset} />
    </>
  )
  if (stage === 0 || stage === 3)
    return (
      <>
        <section className="j-surface bp-review">
          <small>장애 보고 · 원인과 증상 모두 인용 · 로그 12토큰 이내</small>
          <h2>{stage === 0 ? '어떤 행을 보고서에 넣을까요?' : '잡음을 뺀 뒤에도 두 근거가 남을까요?'}</h2>
          <p>
            조사로 확인한 원인은 1행, 증상은 6행입니다. 가상 로그의 행 번호를 빼고 공백 단위로 셉니다. 두
            질문이 각각 발췌한 행에 가중치를 나눕니다. 해당 근거의 가중치가 0.5 이상일 때만 인용합니다.
          </p>
          <p>
            {log.retry ? 'RNN 재도전' : log.first !== undefined ? 'RNN 첫 선택' : '기준 예시'} ·{' '}
            {prev.map((i) => i + 1).join('·')}행{' '}
            {query.retry !== undefined && ' / 직전 질문 · ' + questions[query.retry]}
          </p>
          {logs.map((line, i) =>
            stage === 3 && first ? (
              <label key={i} className="at-pick">
                <input
                  type="checkbox"
                  checked={draft.includes(i)}
                  onChange={() =>
                    update({
                      draft: logs
                        .map((_, j) => j)
                        .filter((j) => (j === i ? !draft.includes(j) : draft.includes(j))),
                      retry: undefined,
                      decision: undefined,
                      transfer: undefined,
                    })
                  }
                />
                {i + 1}행　{line}
              </label>
            ) : (
              <p key={i}>
                {i + 1}행　{line}
              </p>
            ),
          )}
          {stage === 0 ? (
            first ? (
              <>
                <Result ids={first} title="첫 발췌" />
                <h2>이 결과가 나온 이유를 예상하세요</h2>
                <Choices
                  label="원인 예상"
                  items={causes}
                  value={cause}
                  change={(i) => update({ cause: i })}
                />
              </>
            ) : (
              <Choices
                label="첫 발췌"
                items={['위 발췌 사용', '여섯 행 전부', '마지막 세 행']}
                change={(i) => update({ first: [prev, initialRows[2], initialRows[1]][i] })}
              />
            )
          ) : !first || cause === undefined ? (
            <a href="#lab/attention">첫 발췌부터 시작하기</a>
          ) : (
            <>
              <p>
                같은 계산과 두 질문을 유지합니다. 로그는 일치하는 행에 1점, 나머지에 0점을 주고 √2로 나눈 뒤
                Softmax를 적용합니다. 공백 기준 {report(draft).tokens} / 12토큰
              </p>
              <button
                className="mission-next"
                disabled={!draft.length}
                onClick={() => update({ retry: draft })}
              >
                발췌 전후 비교하기
              </button>
              {retry && before && after && (
                <div aria-live="polite">
                  <div className="bp-compare">
                    <Result ids={first} title="첫 발췌" />
                    <Result ids={retry} title="재도전" />
                  </div>
                  <h2>
                    근거 인용{' '}
                    {after.hits === before.hits ? '유지' : after.hits > before.hits ? '개선' : '악화'} ·{' '}
                    {before.hits} → {after.hits}건
                  </h2>
                  <p>
                    첫 예상 · {causes[cause]}　/　{cause === expected ? '예상 일치' : '다시 확인'} ·{' '}
                    {causes[expected]}.{' '}
                    {after.targets.some((t) => !t.present)
                      ? '가중치가 커져도 뺀 근거는 돌아오지 않습니다.'
                      : after.hits < 2
                        ? '두 행이 있어도 다른 행과 가중치를 나눠 기준에 못 미쳤습니다.'
                        : '두 인용을 원문과 대조하세요.'}
                  </p>
                  <Choices
                    label="보고 결정"
                    items={choices}
                    value={decision}
                    change={(i) => update({ decision: i })}
                  />
                  {decision !== undefined && (
                    <>
                      <p>
                        {decision === 2
                          ? '조사자에게 원문과 누락 위험을 전달합니다.'
                          : (decision === 0 ? before : after).pass
                            ? '선택한 발췌는 근거와 예산을 충족합니다.'
                            : '선택한 발췌는 기준 미달입니다. 자동 보고를 보류하세요.'}
                      </p>
                      <h2>새 업무 · 환불 안내 요약</h2>
                      <p>
                        A　구매 후 7일 안에 환불 가능
                        <br />
                        B　행사 배너는 금요일에 종료
                        <br />
                        C　단, 사용한 쿠폰은 환불 제외
                      </p>
                      <p>사용한 쿠폰을 구매 3일째에 환불해 달라는 요청입니다. 어떤 근거를 남기겠습니까?</p>
                      <Choices
                        label="환불 근거"
                        items={[
                          'A만 인용해 환불 안내',
                          'A와 C를 인용해 제외 안내',
                          '원문 전체를 담당자에게 인계',
                        ]}
                        value={transfer}
                        change={(i) => update({ transfer: i })}
                      />
                      {transfer !== undefined && (
                        <div className="j-output">
                          {
                            [
                              '예외를 지우면 오답입니다. C를 복구하세요.',
                              '기본 기간과 예외를 보존했습니다. B만 무관합니다.',
                              '자동 답변을 보류했습니다. A와 C를 표시해 전달하세요.',
                            ][transfer]
                          }
                        </div>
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
      <Choices
        label="관련 없는 문장"
        items={['원본 메모', '알림과 백업 추가']}
        value={noise}
        change={(i) => update({ noise: i })}
      />
      <Choices
        label="증빙"
        items={['증빙 없음', '증빙 있음']}
        value={sign}
        change={(i) => update({ sign: i })}
      />
      <Choices
        label="계산 방식"
        items={['표준 계산', '스케일링 생략', 'Softmax 생략']}
        value={mode}
        change={(i) => update({ mode: i })}
      />
      <section className="j-surface bp-review" aria-live="polite">
        <small>첫 질문 · 증빙은?　/　Q = [1, 0]</small>
        <h2>각 행에서 읽은 값을 더해 증빙을 확인하세요</h2>
        <p>
          같은 입력에서 만든 Q와 K를 내적합니다. 질문 행도 포함합니다.{' '}
          {mode === 1 ? '이번에는 √2로 나누지 않습니다.' : '키가 두 칸이므로 √2로 나눕니다.'}{' '}
          {mode === 2 ? '점수를 그대로 곱합니다.' : 'Softmax로 합이 1인 가중치를 만듭니다.'}
        </p>
        <small>각 행의 내적 → 조정 점수　/　계수 × 값 = 기여량</small>
        {r.names.map((name, i) => (
          <div key={name} className="at-line">
            <div>
              <b>{name}</b>
              <small>
                {r.raw[i]} → {fmt(r.scores[i])}
              </small>
            </div>
            <div>
              <span className="at-bar">
                <i style={{ width: r.weights[i] * 100 + '%' }} />
              </span>
              <code>
                {fmt(r.weights[i])} × {r.v[i]} = {fmt(r.parts[i])}
              </code>
            </div>
          </div>
        ))}
        <p>계수 합 {fmt(r.total)} · 반올림 전 값으로 합산합니다.</p>
        <div className="j-output">
          가중합 {fmt(r.out)} · {r.out > 0 ? '증빙 있음' : '증빙 없음'} ·{' '}
          {r.out > 0 === !!sign ? '원문 일치' : '원문 불일치'}
        </div>
        <p>
          {mode === 2
            ? '계수 합이 1이 아닙니다. 정답이 맞아도 가중 평균으로 해석할 수 없습니다.'
            : noise
              ? '알림과 백업은 질문과 무관하지만 값이 각각 +1입니다. 두 기여량이 더해져 부호까지 바뀔 수 있습니다.'
              : '증빙의 값은 있음 +1, 없음 −1입니다. 저장 완료도 +1입니다. 알림과 백업을 추가해 증빙의 가중치를 비교하세요.'}
        </p>
      </section>
      {stage === 2 && (
        <div className="j-ide">
          <aside>
            <small>▾　MY-AI</small>
            <button aria-pressed="true" onClick={() => inspect(null)}>
              attention.py<span className="j-role">행별 가중치와 가중합</span>
            </button>
          </aside>
          <section className="j-editor">
            <SourceFile
              file={attentionFile(r)}
              selected={selected}
              inspect={inspect}
              highlighted={[6, 7, 8, 9, 10]}
            />
            <section className="j-shell">
              <small>터미널 출력 예시 · 첫 질문</small>
              <code>$ python attention.py</code>
              <div className="j-output" role="status">
                {fmt(r.out)}
              </div>
            </section>
          </section>
        </div>
      )}
      {record}
    </>
  )
}
