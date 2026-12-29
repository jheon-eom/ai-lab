import { Form, Options } from './PracticeForm'
import { LanguageRecord, type LanguageState } from './LanguagePractice'
import { countTokens, fmtState, initialRows, inspectLog, logs, ranges } from './rnnData'
export type LogState = {
  first?: number
  forecast?: number
  cause?: number
  consulted?: boolean
  negative?: boolean
  near?: boolean
  broken?: boolean
  index?: number
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  selected?: number[]
  retry?: number[]
  reason?: number
  decision?: number
  excerpt?: number
  action?: number
}
export type LogProps = {
  state: LogState
  update: (patch: LogState) => void
  reset: () => void
  previous: LanguageState
  resetPrevious: () => void
}
const forecasts = ['원인과 증상을 모두 회수', '둘 중 하나만 회수', '두 근거 모두 놓침']
const causes = [
  '입력에서 필수 행을 뺐다',
  '앞쪽 단서가 뒤로 갈수록 약해졌다',
  '전체를 보내면 모든 정보가 끝까지 남는다',
  '필수 행을 모두 포함하고 두 단서 사이가 짧았다',
]
const reasons = [
  '원인과 증상 사이의 불필요한 행을 줄였다',
  '빠진 근거 행을 추가했다',
  '원문 순서와 전체 내용을 보존했다',
  '첫 선택이 두 조건을 충족해 그대로 유지했다',
]
const decisions = ['첫 구간 유지', '재도전 발췌 채택', '자동 요약 보류 · 원문과 함께 인계']
const clauses = [
  '기본 보관 기간은 30일이다',
  '계약 변경 시 기록한다',
  '공지 수단은 전자우편이다',
  '단 감사 중에는 삭제를 중지한다',
]
const bundles = [[0], [0, 1, 2, 3], [0, 3]]
const actions = [
  '30일이 지나면 삭제를 제안한다',
  '감사 예외를 인용하고 담당자 확인을 요청한다',
  '예외를 확인할 수 없어 자동 답변을 보류한다',
]
function Result({ ids, title }: { ids: number[]; title: string }) {
  const r = inspectLog(ids)
  return (
    <article className="j-surface">
      <strong>
        {title} · {ids.map((i) => i + 1).join('·')}행
      </strong>
      <h2>
        근거 {r.evidence}/2 · 입력 {r.tokens}토큰
      </h2>
      <p>
        원인 ·{' '}
        {r.cause ? '1행 DB 연결 한도 초과' : ids.includes(0) ? '전달했지만 회수 실패' : '입력에서 누락'}
        <br />
        증상 · {r.symptom ? '6행 결제 요청 시간 초과' : '입력에서 누락'}
      </p>
      <small>
        원인 상태 {fmtState(r.last)} · 추가 행 {r.extra.length ? r.extra.map((i) => i + 1).join('·') : '없음'}
      </small>
      <p>{r.pass ? '두 근거와 예산 충족' : r.tokens > 12 ? '입력 예산 초과' : '필수 근거 부족'}</p>
    </article>
  )
}
export function LogRecord({ state, reset }: Pick<LogProps, 'state' | 'reset'>) {
  if (state.first === undefined || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/rnn">장애 로그 첫 선택부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>장애 로그 기록 · {ranges[state.first]}</summary>
      <p>
        {state.consulted ? '이론 참고 · ' : ''}결과 예상 · {forecasts[state.forecast!]}
        <br />
        원인 예상 · {causes[state.cause]}
      </p>
      <div className="mission-pair">
        <Result ids={initialRows[state.first]} title="첫 시도" />
        {state.retry && <Result ids={state.retry} title="재도전" />}
      </div>
      {state.decision !== undefined && <p>판정 · {decisions[state.decision]}</p>}
      <button onClick={reset}>RNN 실습 다시 시작</button>
    </details>
  )
}
export function LogPractice({ state, update, reset, previous, resetPrevious }: LogProps) {
  const { first, stage, retry } = state
  if (first === undefined)
    return (
      <div className="mission">
        <Form
          label="첫 로그 분석하기"
          submit={(get) => update({ first: get('range'), forecast: get('forecast') })}
        >
          <strong>사용자　/　장애 보고서 초안</strong>
          <h2>결제가 느려진 이유를 찾으려면 어디까지 보낼까요?</h2>
          <p>
            메모장에 운영 로그를 붙였습니다. 최초 원인과 최종 증상을 근거 행과 함께 인용해야 합니다. 입력
            예산은 12토큰입니다.
          </p>
          <blockquote>
            {logs.map((text, i) => (
              <div key={text}>
                {i + 1}　{text}
              </div>
            ))}
          </blockquote>
          <p>
            <small>
              가상 장애 기록입니다. 행 번호를 빼고 공백으로 나눈 단어를 한 토큰으로 셉니다. 예산을 넘겨도
              비교할 수 있습니다.
            </small>
          </p>
          <Options
            name="range"
            title="보낼 구간"
            items={ranges.map((s, i) => s + ' · ' + inspectLog(initialRows[i]).tokens + '토큰')}
          />
          <Options name="forecast" title="요약에 남을 근거를 예상하세요" items={forecasts} />
          <p>
            <small>새로고침하면 기록이 사라집니다.</small>
          </p>
        </Form>
        {previous.cause !== undefined && <LanguageRecord state={previous} reset={resetPrevious} />}
      </div>
    )
  const original = initialRows[first]
  if (state.cause === undefined)
    return (
      <div className="mission">
        <Result title="첫 시도" ids={original} />
        <p>
          내 예상 · {forecasts[state.forecast!]}
          <br />이 예시에서는 1행과 6행이 정답 근거입니다. 실제 로그라면 시간 순서만으로 원인을 확정할 수
          없습니다.
        </p>
        <Form label="메모장의 기억 추적하기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="이 결과가 나온 이유를 예상하세요" items={causes} />
        </Form>
      </div>
    )
  if (stage === 'retry') {
    const ids = state.selected ?? original
    const r = inspectLog(ids)
    return (
      <div className="mission">
        <strong>사용자　/　같은 로그에 재도전</strong>
        <h2>보고서에 필요한 행만 남겨 보세요</h2>
        <p>
          첫 선택 · {ranges[first]}
          <br />
          원인 예상 · {causes[state.cause]}
        </p>
        <p>
          모델은 그대로입니다. 한 행을 한 단계로 읽고, 1행에서만 +1을 넣습니다. 마지막 상태가 0.2 이상이면
          원인을 인용합니다. 증상은 6행 포함 여부로 확인합니다.
        </p>
        <fieldset>
          <legend>전달할 행 · 원래 시간 순서 유지</legend>
          {logs.map((text, i) => (
            <label key={text}>
              <input
                type="checkbox"
                checked={ids.includes(i)}
                onChange={(e) =>
                  update({
                    selected: e.target.checked
                      ? [...ids, i].sort((a, b) => a - b)
                      : ids.filter((n) => n !== i),
                  })
                }
              />
              {i + 1}　{text}
            </label>
          ))}
        </fieldset>
        <p role="status">
          입력 {r.tokens} / 12토큰 · 빠진 근거{' '}
          {r.missing.length ? r.missing.map((i) => i + 1).join('·') + '행' : '없음'}
        </p>
        {r.missing.length > 0 && (
          <button onClick={() => update({ selected: [...ids, ...r.missing].sort((a, b) => a - b) })}>
            빠진 근거만 추가하기
          </button>
        )}
        {ids.length ? (
          <Form
            label="같은 로그로 비교하기"
            submit={(get) => update({ retry: ids, reason: get('reason'), stage: 'analysis' })}
          >
            <Options name="reason" title="발췌 근거" items={reasons} />
          </Form>
        ) : (
          <p>분석할 행을 하나 이상 선택하세요.</p>
        )}
      </div>
    )
  }
  if (stage === 'analysis' && retry) {
    const a = inspectLog(original),
      b = inspectLog(retry),
      diff = b.tokens - a.tokens
    return (
      <div className="mission">
        <h2>
          근거 회수 {a.evidence === b.evidence ? '유지' : a.evidence < b.evidence ? '개선' : '악화'} · 입력{' '}
          {diff === 0 ? '유지' : Math.abs(diff) + '토큰 ' + (diff > 0 ? '증가' : '감소')}
        </h2>
        <div className="mission-pair">
          <Result title="첫 시도" ids={original} />
          <Result title="재도전" ids={retry} />
        </div>
        <p>
          선택 근거 · {reasons[state.reason!]}
          <br />
          같은 상태 전달식으로 전체 여섯 행을 보내면 {inspectLog(initialRows[2]).tokens}토큰이고 최종 상태는{' '}
          {fmtState(inspectLog(initialRows[2]).last)}입니다. 1행이 있어도 회수 기준 0.2에 못 미칩니다.
        </p>
        <p>
          {b.missing.length
            ? '필수 근거를 빼면 내용을 복원할 수 없습니다.'
            : b.pass
              ? '원인과 증상을 모두 남겼습니다.'
              : '근거를 포함해도 간격이나 예산 때문에 실패할 수 있습니다.'}{' '}
          입력 토큰만 비교하며 요금과 출력 비용은 계산하지 않습니다.
        </p>
        <Form
          label="보관 정책에 적용하기"
          submit={(get) => update({ decision: get('decision'), stage: 'transfer' })}
        >
          <Options name="decision" title="어떤 방식으로 보고할까요?" items={decisions} />
        </Form>
      </div>
    )
  }
  const choices = bundles.map(
    (ids) =>
      ids.map((i) => i + 1).join('·') +
      '조 · ' +
      ids.reduce((n, i) => n + countTokens(clauses[i]), 0) +
      '토큰',
  )
  if (stage === 'transfer')
    return (
      <div className="mission">
        <h2>감사 중인 기록도 30일 뒤에 지울까요?</h2>
        <p>
          가상 계약서에서 기본 기간과 예외를 함께 확인하세요. 입력은 10토큰 이내입니다. 원문을 직접 대조하며
          실제 삭제는 일어나지 않습니다.
        </p>
        <blockquote>
          {clauses.map((text, i) => (
            <div key={text}>
              {i + 1}조　{text}
            </div>
          ))}
        </blockquote>
        <Form
          label="근거와 답변 판정하기"
          submit={(get) => update({ excerpt: get('excerpt'), action: get('action'), stage: 'finish' })}
        >
          <Options name="excerpt" title="보낼 조항" items={choices} />
          <Options name="action" title="근거에 따라 어떻게 답할까요?" items={actions} />
        </Form>
      </div>
    )
  const picked = state.decision === 0 ? original : retry!
  return (
    <div className="mission">
      <section className="j-surface">
        <strong>계약서 · {choices[state.excerpt!]}</strong>
        <h2>
          {state.action === 1 && state.excerpt === 2
            ? '두 근거와 예산을 모두 지켰습니다'
            : '예외 조항과 입력 예산을 함께 확인하세요'}
        </h2>
        <p>내 선택 · {actions[state.action!]}</p>
        <p>
          근거 {state.excerpt === 0 ? 1 : 2}/2 · 1조와 4조만 보내면 9토큰입니다. 감사 중에는 삭제를 멈추고
          담당자에게 확인합니다. 예외를 빼고 보냈다면 자동 답변을 보류하고 4조를 다시 요청하세요.
        </p>
        <h2>장애 보고 · {decisions[state.decision!]}</h2>
        <p>
          {state.decision === 2
            ? '인계할 때 원인과 증상이 있는 행을 표시하세요.'
            : inspectLog(picked).pass
              ? '근거 두 개와 입력 예산을 충족합니다.'
              : '근거나 예산 조건이 미달합니다. 자동 보고를 보류하세요.'}
        </p>
      </section>
      <LogRecord state={state} reset={reset} />
    </div>
  )
}
