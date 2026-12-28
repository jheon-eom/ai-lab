import { Form, Options } from './PracticeForm'
import { routes, url } from './routes'

const inputs = [
  '문의만 보내기 · 접속이 안 돼요',
  '오류 로그 보내기 · 인증서만료 접속 실패',
  '오류 코드만 보내기 · 인증서만료',
  'AI를 쓰지 않고 담당자에게 인계',
]
const forecasts = ['확인할 대상을 구분한다', '다른 오류와 같은 추천을 한다', '추천 없이 확인을 기다린다']
const causes = [
  '오류 코드가 입력에 없다',
  '서로 다른 로그도 끝말이 같다',
  '오류 코드 자체가 마지막 단어다',
  '담당자에게 확인을 맡겼다',
]
const reasons = [
  '다른 오류와 구분되는 단서를 남긴다',
  '입력량을 줄인다',
  '첫 방식이 이미 적절하다',
  '확인 전에는 추천을 보류한다',
]
const decisions = ['첫 방식 채택', '재도전 방식 채택', '입력 수정 후 재검토', '자동 추천을 끄고 담당자에게 인계']
const limits = ['등록되지 않은 코드가 나타나면', '여러 오류가 동시에 발생하면', '원인 확정이나 실제 조치가 필요하면']
const delivery = [
  '주문번호와 주소를 포함한 원문 전체',
  '마지막 단어 ‘지연’만',
  '상태 코드 ‘집하대기’만',
  '자동 추천을 멈추고 배송 담당자에게 인계',
]
const priorities = [
  '개인정보를 제외하고 상태를 구분한다',
  '입력 길이를 가장 짧게 만든다',
  '정확한 도착 시각은 사람이 확인한다',
]
type Attempt = { input: number; forecast: number }
export type Support = {
  consulted?: boolean
  first?: Attempt
  cause?: number
  context?: string
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  retry?: Attempt
  reason?: number
  decision?: number
  limit?: number
  delivery?: number
  priority?: number
}
type Props = { state: Support; update: (patch: Support) => void }
const results = [
  {
    key: '돼요',
    other: '돼요',
    text: '미등록 단어 · 오류 코드를 요청하세요.',
    otherText: '추천 없음',
    input: 3,
    output: 0,
  },
  { key: '실패', other: '실패', text: '일반 점검', otherText: '일반 점검', input: 3, output: 1 },
  { key: '인증서만료', other: '이름해석실패', text: '인증서 점검', otherText: 'DNS 점검', input: 1, output: 1 },
  { key: '—', other: '—', text: '담당자 확인 대기', otherText: '담당자 확인 대기', input: 0, output: 0 },
]
function Result({ attempt, title }: { attempt: Attempt; title: string }) {
  const r = results[attempt.input]
  return (
    <article className="j-surface">
      <strong>{title}</strong>
      <h2>{inputs[attempt.input]}</h2>
      <small>내 예상 · {forecasts[attempt.forecast]}</small>
      <blockquote>
        {r.key} → {r.text}
      </blockquote>
      <p>
        대조 사례 · {r.other} → {r.otherText}
      </p>
      <b>
        {attempt.input === 2 ? '두 점검 대상 구분' : attempt.input === 3 ? '인계 · 처리 대기' : '점검 대상 구분 실패'}
      </b>
      <p>
        요청 {r.input ? 1 : 0}회 · 입력 {r.input} + 출력 {r.output} = {r.input + r.output}토큰
      </p>
    </article>
  )
}
function AttemptForm({ state, update }: Props) {
  return (
    <Form
      label={state.first ? '두 시도 비교하기' : '첫 추천 확인하기'}
      submit={(get) => {
        const attempt = { input: get('input'), forecast: get('forecast') }
        update(state.first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
      }}
    >
      <strong>사용자　/　{state.first ? '같은 접속 문의에 재도전' : '첫 시도'}</strong>
      <h2>고객 지원 메모에 어떤 점검 항목을 추천할까요?</h2>
      <blockquote>
        “접속이 안 돼요”
        <br />
        <small>오류 로그　인증서만료 접속 실패</small>
      </blockquote>
      <p>
        다른 고객의 ‘이름해석실패 접속 실패’와 구분해 담당자가 확인할 항목을 추천하세요. 원인을 단정하거나 설정을 바꾸면
        안 됩니다. 입력은 최대 3토큰입니다.
      </p>
      {state.first && <p>첫 선택을 복원했습니다. 입력만 유지하거나 바꿔 보세요. 추천 모델과 두 사례는 같습니다.</p>}
      <Options name="input" title="추천기에 무엇을 보낼까요?" items={inputs} initial={state.first?.input} />
      <Options name="forecast" title="결과를 예상하세요" items={forecasts} />
      {state.first && <Options name="reason" title="이렇게 선택한 이유는 무엇인가요?" items={reasons} />}
      <p>
        <small>
          교육용 고정 추천표 · 공백 단위 입력 · 점검 항목 하나를 출력 토큰 하나로 가정합니다. 대조 사례는 별도 예시이며
          사용량에서 제외합니다.
        </small>
      </p>
    </Form>
  )
}
export function SupportStart({ state, update }: Props) {
  if (!state.first)
    return (
      <div className="mission">
        <AttemptForm state={state} update={update} />
      </div>
    )
  return (
    <div className="mission">
      <Result attempt={state.first} title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} />
      <Form label="메모장 자동 완성 구현하기" submit={(get) => update({ cause: get('cause') })}>
        <Options name="cause" title="왜 이런 결과가 나왔을까요?" items={causes} />
      </Form>
    </div>
  )
}
export function SupportRecord({ state, reset }: { state: Support; reset: () => void }) {
  if (!state.first)
    return (
      <p>
        <a href={url(routes.indexOf('day-one'))}>첫 기록이 없습니다. 접속 문의부터 시작하기 →</a>
      </p>
    )
  return (
    <details className="mission">
      <summary>접속 문의 기록 · {inputs[state.first.input]}</summary>
      <p>내 가설 · {causes[state.cause!]}</p>
      <div className="mission-pair">
        <Result attempt={state.first} title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} />
        {state.retry && <Result attempt={state.retry} title="Bigram 재도전" />}
      </div>
      {state.decision !== undefined && (
        <p>
          {decisions[state.decision]} · {limits[state.limit!]} 다시 판단합니다.
        </p>
      )}
      <button onClick={reset}>접속 문의 기록 지우고 다시 시작</button>
    </details>
  )
}
export function SupportEnd({ state, update }: Props) {
  const { first, retry, stage } = state
  if (!first) return null
  if (stage === 'retry')
    return (
      <div className="mission">
        <AttemptForm state={state} update={update} />
      </div>
    )
  if (!retry) return null
  const difference = Number(retry.input === 2) - Number(first.input === 2)
  const choice = state.decision === 0 ? first : state.decision === 1 ? retry : null
  const order = state.delivery
  return (
    <div className="mission">
      {stage === 'analysis' && (
        <>
          <strong>분석　/　접속 문의 두 건 · 같은 추천표</strong>
          <p>
            첫 가설 · {causes[state.cause!]}
            <br />
            재도전 이유 · {reasons[state.reason!]}
          </p>
          <div className="mission-pair">
            <Result attempt={first} title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} />
            <Result attempt={retry} title="재도전" />
          </div>
          <h2>
            점검 대상 구분 ·{' '}
            {first.input === 3 || retry.input === 3 ? '인계 결과 대기' : ['악화', '유지', '개선'][difference + 1]}
          </h2>
          <p>
            추천기는 마지막 단어로 표를 찾습니다. ‘실패’로 끝나는 두 줄은 앞부분이 달라도 같은 칸을 읽습니다.
            ‘인증서만료’와 ‘이름해석실패’는 서로 다른 칸을 읽습니다.
          </p>
          <p>
            메모장 예문을 추가한 실험은 이 추천표를 바꾸지 않습니다. 인계에는 사람의 확인 시간이 필요합니다. 단가와 검토
            시간이 없어 비용과 처리 시간은 미산정입니다.
          </p>
          <Form
            label="새 업무 받기"
            submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
          >
            <Options name="decision" items={decisions} title="어떤 방식을 채택할까요?" />
            <Options name="limit" items={limits} title="언제 다시 검토할까요?" />
          </Form>
        </>
      )}
      {stage === 'transfer' && (
        <Form
          label="배송 안내 판정 보기"
          submit={(get) => update({ delivery: get('delivery'), priority: get('priority'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>배송 문의를 분류하세요</h2>
          <blockquote>
            주문 A · 집하대기 배송 지연
            <br />
            주문 B · 통관대기 배송 지연
          </blockquote>
          <p>
            주문 A를 확인할 부서를 정하세요. 주문번호와 주소는 외부 전송 금지입니다. 두 상태 코드는 추천표에 등록돼
            있습니다. 도착 시각은 확인되지 않았습니다.
          </p>
          <Options name="delivery" title="무엇을 보낼까요?" items={delivery} />
          <Options name="priority" title="어떤 조건을 우선했나요?" items={priorities} />
        </Form>
      )}
      {stage === 'finish' && order !== undefined && (
        <>
          <strong>분석　/　새 업무 판정</strong>
          <h2>{delivery[order]}</h2>
          <p>내 판단 근거 · {priorities[state.priority!]}</p>
          <blockquote>
            {
              [
                '전송 차단 · 주문번호와 주소가 포함됐습니다. 상태 코드만 추리세요.',
                '구분 실패 · 두 주문 모두 ‘지연’만 남아 확인 부서를 나눌 수 없습니다.',
                '집하 담당으로 분류합니다. 통관대기와 구분했지만 도착 시각은 담당자가 확인해야 합니다.',
                '전송 없이 담당자 확인 대기 · 개인정보는 보호되지만 분류는 아직 끝나지 않았습니다.',
              ][order]
            }
          </blockquote>
          <h2>접속 문의 · {decisions[state.decision!]}</h2>
          <p>
            {!choice || choice.input === 3
              ? '검토나 인계가 끝날 때까지 자동 안내는 보류하세요.'
              : choice.input === 2
                ? '점검 항목을 구분했습니다. 실제 원인은 담당자가 확인해야 합니다.'
                : '두 오류에 같은 결과가 나옵니다. 오류 코드를 따로 요청하세요.'}{' '}
            {limits[state.limit!]} 다시 판단하세요.
          </p>
          <p>다음 과제에서는 끝말이 같아도 앞 단어까지 함께 읽으면 추천이 달라지는지 확인합니다.</p>
        </>
      )}
    </div>
  )
}
