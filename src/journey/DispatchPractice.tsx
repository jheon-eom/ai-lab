import { NightRecord } from './BatchPractice'
import { Form, Options } from './PracticeForm'
import { policies, routeTickets, variants, vector, pairs } from './mlpData'

const forecasts = ['오배정 없이 검토 1건 이하', '오배정이 생긴다', '검토가 2건 이상이다']
const causes = [
  '두 표시를 더하면 복합 문의의 점수가 높아진다',
  '입력에서 표시 하나를 놓쳤을 수 있다',
  '자동화보다 명시적인 규칙이 적합할 수 있다',
]
const reasons = [
  '두 표시가 함께 있는 경우만 분리한다',
  '두 값의 조합을 직접 검사할 수 있다',
  '검토량보다 오배정 방지가 우선이다',
  '기존 방식을 그대로 확인한다',
]
const decisions = ['재도전 방식 유지', '재도전 방식에 ReLU 모델 적용', '명시적 규칙 사용', '자동 배정 보류']
const limits = ['새 문의 유형이 추가되면', '표시 추출이 틀리면', '하루 검토 한도를 넘기면']
const transfer = [
  '추출한 값으로 자동 배정',
  '원문을 대조해 빠진 표시를 복구한 뒤 배정',
  '통역 담당자에게 두 건 모두 인계',
]
const grounds = [
  '네 조합을 모두 통과했다',
  '원문과 입력 표시가 일치하지 않는다',
  '새 언어의 추출 품질을 확인해야 한다',
]

type Attempt = { policy: number; forecast: number }
export type DispatchState = {
  first?: Attempt
  cause?: number
  consulted?: boolean
  retry?: Attempt
  reason?: number
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  decision?: number
  limit?: number
  action?: number
  ground?: number
  index?: number
  weights?: number[]
  active?: boolean
  version?: number
}
export type DispatchProps = {
  night?: number
  state: DispatchState
  update: (patch: DispatchState) => void
  reset: () => void
}

function Result({ attempt, title, mode }: { attempt: Attempt; title: string; mode?: number }) {
  const { rows, errors, reviews, pass } = routeTickets(attempt.policy, mode ?? 0)
  return (
    <article className="j-surface">
      <strong>
        {title} · {policies[attempt.policy]}
      </strong>
      <h2>
        오배정 {errors}건 · 검토 {reviews}건
      </h2>
      <p>
        {pass ? '목표 충족' : '목표 미달'} · {attempt.policy < 2 ? variants[mode ?? 0] : '모델 미사용'}
        {mode === undefined &&
          (attempt.forecast === (errors ? 1 : reviews > 1 ? 2 : 0) ? ' · 예상 일치' : ' · 예상 불일치')}
      </p>
      {rows.map((r, i) => (
        <div className="ml-row" key={r.name}>
          <small>
            {r.name} {vector(pairs[i])} · 목표 {r.expected}
          </small>
          <b>
            {r.result} · {r.hold ? '대기' : r.wrong ? '오배정' : '일치'}
          </b>
        </div>
      ))}
      <small>검토 대기는 정답으로 세지 않습니다.</small>
    </article>
  )
}

export function DispatchRecord({ state, reset }: Pick<DispatchProps, 'state' | 'reset'>) {
  if (!state.first || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/mlp">문의 배정 첫 시도부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>문의 배정 기록 · {policies[state.first.policy]}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first} />
        {state.retry && <Result title="재도전" attempt={state.retry} />}
      </div>
      <p>원인 예상 · {causes[state.cause]}</p>
      <button onClick={reset}>MLP 실습 다시 시작</button>
    </details>
  )
}

export function DispatchPractice({ state, update, reset, night }: DispatchProps) {
  const { first, stage, retry, version = 2 } = state
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Form
          label={first ? '같은 네 문의 비교하기' : '첫 배정 확인하기'}
          submit={(get) => {
            const attempt = { policy: get('policy'), forecast: get('forecast') }
            update(first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
          }}
        >
          <strong>사용자　/　{first ? '문의 배정 재도전' : '첫 시도'}</strong>
          <h2>메모장 문의를 어느 팀에 보낼까요?</h2>
          {!first && night !== undefined && <NightRecord plan={night} />}
          <blockquote>
            계정과 결제 중 한 주제만 있으면 전담팀, 둘 다 있거나 둘 다 없으면 종합팀으로 보냅니다.
          </blockquote>
          <p>
            기존 분류기는 표시가 하나라도 있으면 전담팀으로 보냅니다. 네 조합이 한 건씩 들어왔습니다. 잘못
            보낸 건은 없어야 하고 사람은 최대 한 건만 검토할 수 있습니다.
          </p>
          {first && (
            <p>
              첫 선택을 복원했습니다. 기존 분류기는 그대로 둡니다. 모델 교체 효과는 다음 화면에서 따로
              확인합니다.
            </p>
          )}
          <Options title="어떻게 배정할까요?" name="policy" items={policies} initial={first?.policy} />
          <Options title="결과를 예상하세요" name="forecast" items={forecasts} />
          {first && <Options title="선택 근거는 무엇인가요?" name="reason" items={reasons} />}
          <p>
            <small>교육용 가상 문의 · 외부 호출 없음 · 새로고침하면 기록이 사라집니다.</small>
          </p>
        </Form>
      </div>
    )
  if (state.cause === undefined)
    return (
      <div className="mission">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
        <p>내 예상 · {forecasts[first.forecast]}</p>
        <Form label="메모장 추천으로 실험하기" submit={(get) => update({ cause: get('cause') })}>
          <Options
            name="cause"
            title="기존 분류기가 복합 문의를 놓치는 이유를 예상해 보세요"
            items={causes}
          />
          <p>
            두 단서 중 하나만 참이어야 하는 조건을 과일 추천으로 옮깁니다. 점수를 더하는 뉴런 하나로 가능한지
            확인하세요.
          </p>
        </Form>
      </div>
    )
  if (stage === 'analysis' && retry) {
    const a = routeTickets(first.policy, 0),
      b = routeTickets(retry.policy, 0)
    const change = (n: number) => (n === 0 ? '유지' : Math.abs(n) + (n < 0 ? '건 감소' : '건 증가'))
    return (
      <div className="mission">
        <strong>분석　/　같은 분류기에서 처리 방식 비교</strong>
        <h2>
          오배정 {change(b.errors - a.errors)} · 검토 {change(b.reviews - a.reviews)}
        </h2>
        <div className="mission-pair">
          <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
          <Result title="재도전" attempt={retry} />
        </div>
        <p>
          첫 예상 · {forecasts[first.forecast]}
          <br />
          원인 예상 · {causes[state.cause]}
          <br />
          재도전 예상 · {forecasts[retry.forecast]}
          <br />
          근거 · {reasons[state.reason!]}
        </p>
        <h2>모델만 바꾸면 어떻게 될까요?</h2>
        <p>
          재도전의 처리 방식을 고정했습니다. 첫 모델은 두 표시를 더해 0.5를 뺍니다. 나머지 두 모델은 과일
          실습과 같은 두 층을 사용합니다.
        </p>
        <div className="j-choices" role="group" aria-label="배정 모델">
          {variants.map((name, v) => (
            <button key={name} aria-pressed={version === v} onClick={() => update({ version: v })}>
              {name}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <Result title="교체 실험" attempt={retry} mode={version} />
        </div>
        <blockquote>
          {retry.policy >= 2
            ? '규칙 또는 사람에게 맡긴 경우 모델을 바꿔도 결과는 같습니다.'
            : 'ReLU 모델은 네 조합을 구분합니다. 검토로 돌린 건은 모델을 바꿔도 계속 사람이 맡습니다.'}{' '}
          두 표시가 정확하고 규칙이 고정이라면 두 값이 다른지 직접 검사할 수 있습니다.
        </blockquote>
        <Form
          label="새 언어의 문의 검증하기"
          submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
        >
          <Options
            title="어느 방식을 채택할까요?"
            name="decision"
            items={
              retry.policy < 2
                ? decisions
                : [decisions[0], '모두 ReLU 모델로 자동 배정', ...decisions.slice(2)]
            }
          />
          <Options title="언제 다시 판단할까요?" name="limit" items={limits} />
        </Form>
      </div>
    )
  }
  if (stage === 'transfer')
    return (
      <div className="mission">
        <Form
          label="두 문의 판정하기"
          submit={(get) => update({ action: get('action'), ground: get('ground'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>영어 문의에도 자동 배정을 켤까요?</h2>
          <p>
            표시 순서는 [계정, 결제]입니다. 둘 중 하나만 있으면 전담팀으로 배정합니다. 원문을 한 건까지 대조할
            수 있습니다.
          </p>
          <blockquote>
            A　Account locked, charged twice.
            <br />
            계정 잠김과 이중 결제 → [1, 0]
            <br />
            <br />
            B　Payment failed.
            <br />
            결제 실패 → [0, 1]
          </blockquote>
          <Options title="어떤 처리가 적합할까요?" name="action" items={transfer} />
          <Options title="판단 근거를 고르세요" name="ground" items={grounds} />
        </Form>
      </div>
    )
  const useModel = state.decision === 1 && retry!.policy >= 2
  const policy = useModel ? 0 : state.decision === 2 ? 2 : state.decision === 3 ? 3 : retry!.policy
  const picked = routeTickets(policy, state.decision === 1 ? 2 : 0)
  return (
    <div className="mission">
      <strong>분석　/　영어 문의</strong>
      <h2>{transfer[state.action!]}</h2>
      <p>선택 근거 · {grounds[state.ground!]}</p>
      <blockquote>
        {
          [
            '오배정 1건 · 검토 0건. A가 전담팀으로 잘못 갑니다.',
            '오배정 0건 · 검토 1건. A는 종합팀, B는 전담팀으로 갑니다.',
            '두 건 검토 대기 · 검토 한도를 한 건 초과했습니다.',
          ][state.action!]
        }
      </blockquote>
      <p>
        A에서 결제 표시가 빠졌습니다. [1, 0]을 [1, 1]로 고쳐야 합니다. 네 조합을 모두 맞힌 모델도 입력 자체가
        잘못되면 오배정할 수 있습니다.
      </p>
      <h2>기존 문의 · {useModel ? '모두 ReLU 모델로 자동 배정' : decisions[state.decision!]}</h2>
      <p>
        {policies[policy]} · 오배정 {picked.errors}건 · 검토 {picked.reviews}건.{' '}
        {policy >= 2 ? '모델을 사용하지 않습니다. ' : ''}
        {picked.pass ? '이번 네 건의 목표를 충족했습니다.' : '운영 전 추가 조치가 필요합니다.'}{' '}
        {limits[state.limit!]} 다시 판단하세요.
      </p>
      <DispatchRecord state={state} reset={reset} />
    </div>
  )
}
