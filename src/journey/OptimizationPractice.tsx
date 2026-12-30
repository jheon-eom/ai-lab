import { optimization as decisions } from './story/decisions'
import { TrainingRecord, type TrainingState } from './TrainingPractice'
import { Form, Options } from './PracticeForm'
import { fmt } from './backpropData'
import { trials } from './optimizerData'

type Attempt = { plan: number; forecast: number }
export type OptimizationState = {
  first?: Attempt
  retry?: Attempt
  consulted?: boolean
  cause?: number
  reason?: number
  decision?: number
  action?: number
  evidence?: number
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  rate?: number
  adam?: boolean
  round?: number
}
export type PracticeProps = {
  previous: TrainingState
  resetPrevious: () => void
  state: OptimizationState
  update: (patch: OptimizationState) => void
  reset: () => void
}
const criteria = '마지막 검증 손실은 1.1비트 이하, 직전보다 가장 많이 오른 폭은 0.3비트 이하여야 합니다.'
const forecasts = ['두 조건 모두 통과', '마지막 손실 또는 상승 폭 초과']
const causes = [
  '학습률이 크면 좋은 지점을 지나칠 수 있다',
  '첫 갱신이 좋으면 끝까지 안정적이다',
  '지난 기울기도 다음 이동에 영향을 줄 수 있다',
]
const reasons = [
  '첫 갱신의 검증 손실이 가장 낮다',
  '네 번의 최종값과 최대 상승 폭을 함께 확인했다',
  '마지막 학습 손실만 확인했다',
]
const actions = ['경사하강법 후보 승인', 'Adam 후보 승인', '둘 다 보류하고 같은 예산으로 재검증 요청']
const evidence = [
  '마지막 숫자가 가장 낮다',
  '한 후보는 중간에 급등했고 다른 후보는 예산을 초과했다',
  'Adam은 언제나 안정적이다',
]

function Result({ attempt, title }: { attempt: Attempt; title: string }) {
  const r = trials[attempt.plan]
  return (
    <article className="j-surface">
      <strong>
        {title} · {r.label}
      </strong>
      <h2>{r.pass ? '두 조건 통과' : '기준 미달'}</h2>
      <p>예상 · {forecasts[attempt.forecast]}</p>
      <p>
        검증 손실 추이 (비트)
        <br />
        {[r.rows[0].before, ...r.rows.map((x) => x.after)].map((x) => fmt(x.valid)).join(' → ')}
      </p>
      <p>
        최종 {fmt(r.last)} · 최대 상승 {fmt(r.jump)}비트
      </p>
    </article>
  )
}
export function OptimizationRecord({ state, reset }: Pick<PracticeProps, 'state' | 'reset'>) {
  if (!state.first || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/optimizer">학습 설정 첫 선택부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>최적화 기록 · {trials[state.first.plan].label}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first} />
        {state.retry && <Result title="재도전" attempt={state.retry} />}
      </div>
      <p>원인 예상 · {causes[state.cause]}</p>
      {state.decision !== undefined && <p>최종 선택 · {decisions[state.decision]}</p>}
      <button onClick={reset}>최적화 실습 다시 시작</button>
    </details>
  )
}
export function OptimizationPractice({ state, update, reset, previous, resetPrevious }: PracticeProps) {
  const { first, retry, stage } = state
  const prior = previous.first && previous.cause !== undefined
    ? <TrainingRecord state={previous} reset={resetPrevious} />
    : null
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Form
          label={first ? '같은 예산으로 비교하기' : '첫 설정 검사하기'}
          submit={(get) => {
            const attempt = { plan: get('plan'), forecast: get('forecast') }
            update(
              first
                ? { retry: attempt, reason: get('reason'), stage: 'analysis' }
                : { first: attempt, rate: trials[attempt.plan].rate },
            )
          }}
        >
          <strong>사용자　/　{first ? '재도전' : '첫 시도'}</strong>
          <h2>메모장 추천기를 네 번 갱신한다면?</h2>
          <p>
            야간 학습에 쓸 설정 하나를 고르세요. 앞 실습의 ‘오늘 나는’ 메모 두 건으로 매번 가중치를
            조정합니다. 새 메모 네 건에서 결과가 안정적이면 다음 검토로 넘깁니다.
          </p>
          <blockquote>
            {criteria}
            <br />
            시작 손실 2.0001비트 · 낮을수록 좋음
          </blockquote>
          {first ? (
            <p>첫 선택을 복원했습니다. 원인 예상 · {causes[state.cause!]}</p>
          ) : (
            <p>아래는 첫 갱신 직후의 검증 손실입니다. 남은 세 번의 결과를 예상해 보세요.</p>
          )}
          <Options
            name="plan"
            title="학습 설정"
            items={trials.map((r) => r.label + ' · 첫 검증 ' + fmt(r.rows[0].after.valid) + '비트')}
            initial={first?.plan}
          />
          <Options name="forecast" title="네 번 뒤의 예상" items={forecasts} />
          {first && <Options name="reason" title="선택 근거" items={reasons} />}
          <small>교육용 예시입니다. 새로고침하면 선택 기록이 사라집니다.</small>
        </Form>
        {prior}
      </div>
    )
  if (state.cause === undefined)
    return (
      <div className="mission">
        <Result attempt={first} title="첫 시도" />
        <Form label="가중치 이동 추적하기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="설정마다 결과가 다른 이유는 무엇일까요?" items={causes} />
        </Form>
      </div>
    )
  if (stage === 'analysis' && retry) {
    const a = trials[first.plan],
      b = trials[retry.plan]
    const delta = b.last - a.last
    return (
      <div className="mission">
        <div className="mission-pair">
          <Result title="첫 시도" attempt={first} />
          <Result title="재도전" attempt={retry} />
        </div>
        <h2>
          최종 검증 손실{' '}
          {delta === 0 ? '유지' : fmt(Math.abs(delta)) + '비트 ' + (delta < 0 ? '감소' : '증가')}
        </h2>
        <p>
          {criteria}{' '}
          {a.adam !== b.adam && a.rate !== b.rate
            ? '두 조건을 함께 바꿔 어느 쪽의 영향인지 분리할 수 없습니다.'
            : a.adam !== b.adam
              ? '학습률을 고정하고 갱신 규칙만 바꿨습니다.'
              : a.rate !== b.rate
                ? '갱신 규칙을 고정하고 학습률만 바꿨습니다.'
                : '같은 설정을 유지했습니다.'}
        </p>
        <p>
          선택 근거 · {reasons[state.reason!]}
          <br />
          {state.reason === 1
            ? '두 조건은 설정을 거르는 기준입니다. 출시 전에는 별도 평가가 필요합니다.'
            : '첫 결과나 학습 손실만으로 검증 중의 급등을 확인할 수 없습니다.'}
        </p>
        <Form
          label="검색 모델에 적용하기"
          submit={(get) => update({ decision: get('decision'), stage: 'transfer' })}
        >
          <Options name="decision" title="어떤 설정을 다음 검토로 넘길까요?" items={decisions} />
        </Form>
      </div>
    )
  }
  if (stage === 'transfer')
    return (
      <div className="mission">
        <Form
          label="검색 후보 판정하기"
          submit={(get) => update({ action: get('action'), evidence: get('evidence'), stage: 'finish' })}
        >
          <h2>검색어 추천 모델도 같은 기준으로 고를 수 있을까요?</h2>
          <p>
            이번에는 갱신 네 번 이내, 최종 검증 손실 1.0비트 이하, 최대 상승 폭 0.2비트 이하가 조건입니다.
            같은 검색어로 측정한 가상 기록이며 첫 숫자는 시작값입니다.
          </p>
          <blockquote>
            경사하강법 · 1.6 → 1.1 → 1.5 → 1.0 → 0.9
            <br />
            Adam · 1.6 → 1.4 → 1.3 → 1.2 → 1.1 → 0.8
          </blockquote>
          <Options name="action" title="승인 여부" items={actions} />
          <Options name="evidence" title="판정 근거" items={evidence} />
        </Form>
      </div>
    )
  const chosen = state.decision === 0 ? first : retry
  return (
    <div className="mission">
      <section className="j-surface">
        <strong>검색어 추천 · {actions[state.action!]}</strong>
        <h2>
          {state.action === 2 && state.evidence === 1
            ? '보류 판단과 근거가 일치합니다'
            : '두 후보 모두 조건을 다시 확인하세요'}
        </h2>
        <p>내 근거 · {evidence[state.evidence!]}</p>
        <p>
          경사하강법은 1.1에서 1.5로 0.4비트 올랐습니다. Adam은 네 번에서 멈추면 1.1비트입니다. 다섯 번째
          결과를 비교에 넣을 수 없습니다.
        </p>
        <h2>메모장 · {decisions[state.decision!]}</h2>
        <p>
          {state.decision === 2
            ? '담당자에게 네 번의 추이와 평가 사례를 전달하세요.'
            : chosen && trials[chosen.plan].pass
              ? '검토 기준을 통과했습니다. 다른 시기의 메모로도 확인하세요.'
              : '선택한 설정이 기준에 미달합니다. 자동 적용을 보류하세요.'}
        </p>
      </section>
      <OptimizationRecord state={state} reset={reset} />
      {prior}
    </div>
  )
}
