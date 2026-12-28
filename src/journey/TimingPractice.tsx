import { Form, Options } from './PracticeForm'

const prompts = [
  '증상만 · 접속실패',
  '시간대와 증상 · 새벽 접속실패',
  '배포 기준 시점과 증상 · 배포후 접속실패',
  '고객에게 발생 시각을 다시 질문',
  'AI를 사용하지 않고 담당자에게 인계',
]
const predictions = ['시점에 맞는 점검 항목을 찾는다', '시점과 관계없이 같은 항목이 나온다', '답변을 기다린다']
const causes = [
  '입력에 배포 기준 시점이 없다',
  '두 단어의 조합을 학습한 적이 없다',
  '시점과 증상이 함께 일치했다',
  '확인 전까지 판단을 보류했다',
]
const reasons = [
  '시점에 따라 달라지는 단서를 남긴다',
  '현재 방식이 충분하다',
  '오류 기록을 더 확인한다',
  '입력량을 줄인다',
]
const decisions = ['첫 방식 채택', '재도전 방식 채택', '조건을 수정해 재검토', '자동 추천을 끄고 인계']
const limits = ['배포 시점이 누락되면', '같은 조합의 기록이 부족하면', '실제 복구 조치가 필요하면']
const options = [
  '‘취소’만 보고 가장 흔한 절차를 확정한다',
  '발송 전인지 후인지 고객에게 묻는다',
  '상담 담당자에게 인계한다',
]
const grounds = ['처리 속도가 중요하다', '발송 단계에 따라 절차가 달라진다', '고객이 상태를 확인할 수 없다']
type Attempt = { input: number; prediction: number }
export type Timing = {
  consulted?: boolean
  first?: Attempt
  cause?: number
  triedBackup?: boolean
  compareBackup?: boolean
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  retry?: Attempt
  reason?: number
  decision?: number
  limit?: number
  order?: number
  ground?: number
}
type Props = { state: Timing; update: (patch: Timing) => void }
const outcomes = [
  ['접속실패', '일반 점검 · 시점 구분 불가', 1, 1],
  ['새벽 접속실패 → 접속실패', '일반 점검 · 두 토큰 기록이 없어 한 토큰으로 복귀', 2, 1],
  ['배포후 접속실패', '배포 변경점 점검 · 배포 전과 구분', 2, 1],
  ['조회 없음', '발생 시각 확인 대기 · 추가 질문 1회', 0, 0],
  ['조회 없음', '담당자 확인 대기', 0, 0],
] as const
function Result({ attempt, title }: { attempt: Attempt; title: string }) {
  const [key, result, input, output] = outcomes[attempt.input]
  return (
    <article className="j-surface">
      <strong>{title}</strong>
      <h2>{prompts[attempt.input]}</h2>
      <small>내 예상 · {predictions[attempt.prediction]}</small>
      <blockquote>{result}</blockquote>
      <p>조회 경로 · {key}</p>
      <b>
        입력 {input} + 출력 {output} = {input + output}토큰
      </b>
    </article>
  )
}
function Request({ state, update }: Props) {
  return (
    <Form
      label={state.first ? '시점별 결과 비교하기' : '점검 추천 확인하기'}
      submit={(get) => {
        const attempt = { input: get('timing'), prediction: get('prediction') }
        update(state.first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
      }}
    >
      <strong>사용자　/　{state.first ? '같은 장애에 재도전' : '접속 문의 후속 조사'}</strong>
      <h2>배포 전과 후의 장애를 구분할 수 있을까요?</h2>
      <blockquote>
        “접속이 안 돼요.”
        <br />
        새벽 02:00 배포 완료　→　02:08 접속 실패
      </blockquote>
      <p>
        이번에는 오류 코드가 없습니다. 같은 날 01:50에 발생한 장애와 구분해 담당자가 먼저 볼 항목을 추천하세요. 원인
        확정과 복구 조치는 담당자가 맡습니다.
      </p>
      {state.first && <p>첫 설정을 복원했습니다. 추천표와 백오프 설정은 그대로입니다.</p>}
      <Options
        name="timing"
        title="최대 두 토큰으로 요청하거나 확인을 보류하세요"
        items={prompts}
        initial={state.first?.input}
      />
      <Options name="prediction" title="결과를 예상하세요" items={predictions} />
      {state.first && <Options name="reason" title="이 방식을 선택한 이유는 무엇인가요?" items={reasons} />}
      <p>
        <small>
          교육용 가상 기록 · 공백으로 입력을 나누고 추천 한 항목을 1토큰으로 셉니다. 사람이 묻거나 인계하면 모델을
          호출하지 않습니다. 새로고침하면 기록이 사라집니다.
        </small>
      </p>
    </Form>
  )
}
export function TimingRecord({ state, reset }: { state: Timing; reset: () => void }) {
  if (!state.first) return null
  return (
    <details className="mission">
      <summary>Trigram 기록 · {prompts[state.first.input]}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first} />
        {state.retry && <Result title="시점 재도전" attempt={state.retry} />}
      </div>
      {state.cause !== undefined && <p>가설 · {causes[state.cause]}</p>}
      {state.decision !== undefined && (
        <p>
          {decisions[state.decision]} · {limits[state.limit!]} 다시 검토합니다.
        </p>
      )}
      <button onClick={reset}>Trigram 기록 지우고 다시 시작</button>
    </details>
  )
}
export function TimingPractice({ state, update }: Props) {
  const { first, retry, stage, order } = state
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Request state={state} update={update} />
      </div>
    )
  if (!retry)
    return (
      <div className="mission">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
        <Form label="두 토큰 추천 구현하기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="이 결과가 나온 이유를 예상해 보세요" items={causes} />
        </Form>
      </div>
    )
  const difference = Number(retry.input === 2) - Number(first.input === 2)
  const chosen = state.decision === 0 ? first : state.decision === 1 ? retry : null
  return (
    <div className="mission">
      {stage === 'analysis' && (
        <>
          <strong>분석　/　같은 추천표 · 백오프 사용</strong>
          <h2>
            시점 구분 · {first.input > 2 || retry.input > 2 ? '확인 대기' : ['악화', '유지', '개선'][difference + 1]}
          </h2>
          <p>
            첫 가설 · {causes[state.cause!]}
            <br />
            재도전 근거 · {reasons[state.reason!]}
          </p>
          <div className="mission-pair">
            <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
            <Result title="재도전" attempt={retry} />
          </div>
          <p>
            ‘배포전 접속실패’는 일반 점검, ‘배포후 접속실패’는 변경점 점검을 추천합니다. ‘새벽’은 두 사건에 모두
            해당하며 이 표에는 없습니다. 인계와 질문은 미완료입니다. 단가와 확인 시간이 없어 비용과 대기 시간은
            미산정입니다.
          </p>
          <section className="j-surface">
            <strong>별도 실험　/　입력 고정 · 시스템만 변경</strong>
            <h2>새벽 접속실패</h2>
            <div className="j-choices">
              <button aria-pressed={!state.compareBackup} onClick={() => update({ compareBackup: false })}>
                두 토큰만 조회
              </button>
              <button aria-pressed={!!state.compareBackup} onClick={() => update({ compareBackup: true })}>
                한 토큰 재조회 허용
              </button>
            </div>
            <p role="status">
              {state.compareBackup
                ? '일반 점검 · 추천은 돌아왔지만 시점은 사라졌습니다.'
                : '추천 없음 · 새벽 접속실패를 관측한 기록이 없습니다.'}
            </p>
            <small>이 예시는 두 시도의 사용량에 포함하지 않습니다.</small>
          </section>
          <Form
            label="다른 문의 받기"
            submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
          >
            <Options name="decision" title="어떤 방식을 채택할까요?" items={decisions} />
            <Options name="limit" title="언제 다시 검토할까요?" items={limits} />
          </Form>
        </>
      )}
      {stage === 'transfer' && (
        <Form
          label="취소 안내 판정 보기"
          submit={(get) => update({ order: get('order'), ground: get('ground'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>“선물 주문을 취소하고 싶어요.”</h2>
          <p>
            발송 전에는 즉시 취소, 발송 후에는 반품 접수가 필요한 가상 상점입니다. 주문 상태가 없고 ‘선물 취소’ 기록도
            없습니다. 잘못된 절차를 확정하면 안 됩니다.
          </p>
          <Options name="order" title="어떻게 안내할까요?" items={options} />
          <Options name="ground" title="판단 근거를 고르세요" items={grounds} />
        </Form>
      )}
      {stage === 'finish' && order !== undefined && (
        <>
          <strong>분석　/　취소 안내 판정</strong>
          <h2>{options[order]}</h2>
          <p>선택 근거 · {grounds[state.ground!]}</p>
          <blockquote>
            {
              [
                '확정 보류 · 흔한 절차가 이 주문에도 맞는지는 알 수 없습니다. 발송 상태부터 확인하세요.',
                '추가 질문 1회 · 답변 전에는 취소를 확정하지 마세요. 고객도 모르면 담당자에게 넘기세요.',
                '담당자 확인 대기 · 주문 기록을 확인한 뒤 절차를 안내하세요.',
              ][order]
            }
          </blockquote>
          <h2>접속 문의 · {decisions[state.decision!]}</h2>
          <p>
            {!chosen || chosen.input > 2
              ? '확인이 끝날 때까지 자동 판단을 보류하세요.'
              : chosen.input === 2
                ? '배포 전후를 구분했습니다. 배포가 원인이라는 증거는 아닙니다.'
                : '시점을 구분하지 못했습니다. 기록에서 배포 전후를 확인하세요.'}{' '}
            {limits[state.limit!]} 다시 검토하세요.
          </p>
        </>
      )}
    </div>
  )
}
