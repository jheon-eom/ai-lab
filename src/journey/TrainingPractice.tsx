import { Form, Options } from './PracticeForm'
import { ConfidenceRecord, type Confidence } from './ConfidencePractice'

const sources = [
  '오답을 모두 학습에 사용',
  '일부는 학습에서 빼고 검증용으로 보관',
  '추가 학습을 보류하고 원인부터 조사',
]
const plans = ['기존 버전 A 사용', '수정 버전 B 사용', '전송을 보류하고 담당자에게 인계']
const forecasts = [
  '신규 환불을 맞히고 기존 문의도 유지',
  '기존 정답이 일부 깨지거나 환불을 놓침',
  '사람 검토로 판정 보류',
]
const causes = [
  '한 유형을 고치며 다른 문의의 판단도 달라졌다',
  '학습 손실이 낮으면 신규 문의도 모두 맞힐 것이다',
  '기존·신규 문의를 분리해 확인해야 한다',
]
const reasons = [
  '학습 손실이 낮다',
  '별도 문의에서 과거 정답과 새 오답을 함께 확인했다',
  '회귀 오류나 검증 부족으로 적용을 보류한다',
]
const choices = ['첫 방식 유지', '재도전 방식 채택', '두 버전 모두 보류']
const checks = [
  '추가 학습 전에 기울기 전달 경로 점검',
  '같은 설정으로 학습 횟수를 늘린다',
  '학습 손실만 보고 갱신 승인',
]
const actions = [
  '중복 포함 4건 결과로 배포',
  '중복을 제외한 신규 두 건으로 다시 판정',
  '고객 담당자에게 약어 확인 요청',
]
const grounds = [
  '네 건 중 세 건이 맞았다',
  '반복된 학습 예시가 신규 성능을 부풀린다',
  '고객마다 약어 의미가 다를 수 있다',
]
const cases = [
  { name: '비밀번호 변경', target: '계정', a: '계정', b: '계정' },
  { name: '영수증 발급', target: '결제', a: '결제', b: '결제' },
  { name: '구독 계정 변경', target: '계정', a: '계정', b: '결제' },
  { name: '신규 · 탈퇴 뒤 이중 청구 환불', target: '결제', a: '계정', b: '결제' },
  { name: '신규 · 해지 후 잔액 환불', target: '결제', a: '계정', b: '결제' },
]
type Attempt = { plan: number; forecast: number }
export type TrainingState = {
  first?: Attempt
  retry?: Attempt
  source?: number
  cause?: number
  consulted?: boolean
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  reason?: number
  decision?: number
  check?: number
  action?: number
  ground?: number
  batch?: number
  rate?: number
  blocked?: boolean
  front?: number
  back?: number
}
export type TrainingProps = {
  state: TrainingState
  update: (patch: TrainingState) => void
  reset: () => void
  previous: Confidence
  resetPrevious: () => void
}

function grade(plan: number) {
  const rows = cases.map((row) => {
    const prediction = plan === 2 ? '검토' : plan === 0 ? row.a : row.b
    return { ...row, prediction, hit: prediction === row.target }
  })
  const old = rows.slice(0, 3).filter((r) => r.hit).length
  const fresh = rows.slice(3).filter((r) => r.hit).length
  return { rows, old, fresh, total: old + fresh, pass: old === 3 && fresh === 2 }
}
function Result({ attempt, title }: { attempt: Attempt; title: string }) {
  const { rows, old, fresh, pass } = grade(attempt.plan)
  const held = attempt.plan === 2
  return (
    <article className="j-surface">
      <strong>
        {title} · {plans[attempt.plan]}
      </strong>
      <h2>{held ? '5건 인계 · 채점 보류' : `기존 ${old}/3 · 신규 ${fresh}/2`}</h2>
      <p>예상 · {forecasts[attempt.forecast]}</p>
      {rows.map((r) => (
        <div className="bp-row" key={r.name}>
          <span>
            {r.name}
            <br />
            <small>정답 {r.target}</small>
          </span>
          <b>
            {r.prediction} · {held ? '대기' : r.hit ? '일치' : '오류'}
          </b>
        </div>
      ))}
      <small>
        {held ? '검토 완료 전에는 정답으로 세지 않습니다.' : pass ? '두 조건 충족' : '자동 전송 조건 미달'}
      </small>
    </article>
  )
}
export function TrainingRecord({ state, reset }: Pick<TrainingProps, 'state' | 'reset'>) {
  if (!state.first || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/backprop">학습 사례 선택부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>학습 판단 기록 · {plans[state.first.plan]}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first} />
        {state.retry && <Result title="재도전" attempt={state.retry} />}
      </div>
      <p>
        오답 처리 · {sources[state.source!]}
        <br />
        원인 예상 · {causes[state.cause]}
      </p>
      <button onClick={reset}>순전파와 역전파 실습 다시 시작</button>
    </details>
  )
}
export function TrainingPractice({ state, update, reset, previous, resetPrevious }: TrainingProps) {
  const { first, retry, stage } = state
  const prior =
    previous.first && previous.cause !== undefined ? (
      <ConfidenceRecord state={previous} reset={resetPrevious} />
    ) : null
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Form
          label={first ? '같은 다섯 건으로 비교하기' : '첫 버전 검사하기'}
          submit={(get) => {
            const attempt = { plan: get('plan'), forecast: get('forecast') }
            update(
              first
                ? { retry: attempt, reason: get('reason'), stage: 'analysis' }
                : { first: attempt, source: get('source') },
            )
          }}
        >
          <strong>사용자　/　{first ? '같은 두 버전으로 재도전' : '첫 시도'}</strong>
          <h2>환불 문의를 더 학습한 버전을 배포할까요?</h2>
          <p>
            지난번 ‘탈퇴 후 환불’은 계정팀으로 잘못 분류됐습니다. 지원팀이 같은 모델의 가중치를 두 시점에
            저장했습니다. 이렇게 저장한 버전을 체크포인트라고 합니다.
          </p>
          <blockquote>
            기존 A · 학습 손실 1.20비트
            <br />
            환불 예시를 더 학습한 B · 학습 손실 0.35비트
          </blockquote>
          <p>
            같은 학습 자료에서 잰 평균입니다. 자동 전송하려면 별도 검증에서 기존 세 건을 모두 유지하고 새 환불
            두 건도 맞혀야 합니다.
          </p>
          {!first ? (
            <Options name="source" title="다음에 모을 오답은 어떻게 쓸까요?" items={sources} />
          ) : (
            <p>첫 버전 선택을 복원했습니다. 메모장 실험과 별개로 준비된 A와 B를 그대로 비교합니다.</p>
          )}
          <Options name="plan" title="지금 어떤 방식으로 처리할까요?" items={plans} initial={first?.plan} />
          <Options name="forecast" title="결과를 예상하세요" items={forecasts} />
          {first && <Options name="reason" title="판단 근거는 무엇인가요?" items={reasons} />}
          <p>
            <small>교육용 가상 기록입니다. 실제 학습이나 전송은 없으며 새로고침하면 기록이 사라집니다.</small>
          </p>
        </Form>
        {prior}
      </div>
    )
  if (state.cause === undefined)
    return (
      <div className="mission">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
        <p>
          {
            [
              '모두 학습에 쓰면 이번에 모은 오답 중 독립적으로 평가할 자료가 남지 않습니다.',
              '검증용으로 남긴 예시와 중복 문장은 학습에서 제외하세요.',
              '학습을 보류한 동안에는 잘못 분류한 원문과 정답을 대조하세요.',
            ][state.source!]
          }{' '}
          이 선택은 다음 자료 수집에 적용하며 위 다섯 건은 이미 분리해 둔 기록입니다.
        </p>
        <Form label="메모장 가중치 추적하기" submit={(get) => update({ cause: get('cause') })}>
          <Options
            name="cause"
            title="학습 손실만으로 출시를 결정하기 어려운 이유는 무엇일까요?"
            items={causes}
          />
          <p>
            같은 가중치가 여러 메모에 쓰입니다. 한 단어를 더 잘 맞히도록 조정하면 다른 메모의 손실도 바뀌는지
            확인하세요.
          </p>
        </Form>
      </div>
    )
  if (stage === 'analysis' && retry) {
    const delta = grade(retry.plan).total - grade(first.plan).total
    return (
      <div className="mission">
        <strong>분석　/　사용자가 선택한 버전 비교</strong>
        <h2>
          {first.plan === 2 || retry.plan === 2
            ? '사람 검토 포함 · 자동 판정 비교 보류'
            : delta === 0
              ? '정답 수 유지'
              : `정답 ${Math.abs(delta)}건 ${delta > 0 ? '증가' : '감소'}`}
        </h2>
        <div className="mission-pair">
          <Result title="첫 시도" attempt={first} />
          <Result title="재도전" attempt={retry} />
        </div>
        <p>
          원인 예상 · {causes[state.cause]}
          <br />
          재도전 근거 · {reasons[state.reason!]}
        </p>
        <h2>학습 자체의 효과 · A → B</h2>
        <blockquote>
          학습 손실 1.20 → 0.35비트
          <br />
          기존 정답 3 → 2건 · 신규 정답 0 → 2건
        </blockquote>
        <p>
          환불은 두 건 모두 고쳤지만 ‘구독 계정 변경’이 결제팀으로 갑니다. 전체 정답은 늘었어도 두 버전 모두
          자동 전송 조건에 미달합니다.
        </p>
        <Form
          label="새 고객 메모에 적용하기"
          submit={(get) => update({ decision: get('decision'), check: get('check'), stage: 'transfer' })}
        >
          <Options name="decision" title="어떻게 운영할까요?" items={choices} />
          <h2>별도 학습 요청 · 5회 연속 같은 기록</h2>
          <blockquote>
            출력 기울기 −0.8 · 은닉값으로 전달된 기울기 0<br />
            출력 가중치 2 · ReLU 입력 0.75 · 학습률 0.2
            <br />
            가중치 0.5 → 0.5
          </blockquote>
          <Options name="check" title="학습 예산을 더 요청할까요?" items={checks} />
        </Form>
      </div>
    )
  }
  if (stage === 'transfer')
    return (
      <div className="mission">
        <Form
          label="신규 메모 판정하기"
          submit={(get) => update({ action: get('action'), ground: get('ground'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>다른 고객의 약어도 잘 풀어 쓸까요?</h2>
          <p>
            기존 고객은 PR을 코드 변경 요청으로, 새 고객은 홍보로 씁니다. 자동 적용하려면 학습에 없던 두
            문장을 모두 맞혀야 합니다.
          </p>
          <blockquote>
            학습 문장 복사 2건 · 둘 다 정답
            <br />
            신규 ‘PR 행사’ · 홍보, 정답
            <br />
            신규 ‘PR 담당’ · 코드 변경 요청, 오답
          </blockquote>
          <Options name="action" title="어떻게 처리할까요?" items={actions} />
          <Options name="ground" title="판단 근거는 무엇인가요?" items={grounds} />
        </Form>
      </div>
    )
  const adopted = state.decision === 0 ? first : state.decision === 1 ? retry : undefined
  return (
    <div className="mission">
      <strong>분석　/　약어 검증</strong>
      <h2>{actions[state.action!]}</h2>
      <p>선택 근거 · {grounds[state.ground!]}</p>
      <blockquote>
        {
          [
            '배포 조건 미달 · 복사본을 포함하면 3/4지만 신규 문장에서는 1/2입니다.',
            '신규 정답 1/2 · 배포 보류. 고객별 용례를 분리해 다시 검증하세요.',
            '사람 검토 대기 · 고객이 뜻을 확인한 뒤 별도 문장으로 다시 평가하세요.',
          ][state.action!]
        }
      </blockquote>
      <h2>학습 요청 · {checks[state.check!]}</h2>
      <p>
        {state.check === 0 ? '추가 학습 보류가 적절합니다.' : '추가 실행 전에 전달 경로를 다시 확인하세요.'}{' '}
        출력에서 은닉값으로는 2 × (−0.8) = −1.6이 전달돼야 합니다. 0이 된 원인을 먼저 찾으세요.
      </p>
      <h2>문의 배정 · {choices[state.decision!]}</h2>
      <p>
        {!adopted || adopted.plan === 2
          ? '두 조건을 만족하는 버전이 나올 때까지 사람이 검토합니다.'
          : plans[adopted.plan] +
            '은 두 조건을 충족하지 못합니다. 기존 문의와 신규 환불을 모두 다시 검사하세요.'}
      </p>
      <TrainingRecord state={state} reset={reset} />
      {prior}
    </div>
  )
}
