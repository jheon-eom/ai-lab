import { Form, Options } from './PracticeForm'
import { VersionRecord, type VersionState } from './VersionPractice'
import { DispatchRecord, type DispatchState } from './DispatchPractice'
import { assess, policies, pct } from './softmaxData'

const forecasts = ['오전송 없이 검토 2건 이하', '잘못 전송한 문의가 있다', '검토 한도 초과']
const causes = [
  '두 후보의 점수 차이가 크면 1위가 틀려도 확률이 높다',
  '90% 이상은 항상 정확하다',
  '문의 유형별 오류 기록을 더 확인해야 한다',
]
const reasons = [
  '점수 차이만으로 정답을 보장할 수 없다',
  '검토량을 줄이는 것이 우선이다',
  '새 유형은 검증할 때까지 자동화를 보류한다',
  '처음 선택의 결과를 유지한다',
]
const decisions = ['첫 방식으로 제한 운영', '재도전 방식으로 제한 운영', '추가 검증까지 자동 전송 중단']
const limits = [
  '환불 외 유형에서도 오전송이 나오면',
  '검토가 두 건을 넘으면',
  '모델이나 입력 전처리가 바뀌면',
]
const actions = [
  '1위가 95% 이상이면 배포 승인',
  '테스트 실패를 차단하고 통과 건만 승인',
  '두 건 모두 담당자에게 인계',
]
const grounds = [
  '가장 높은 확률이 95%를 넘었다',
  '필수 테스트 통과가 승인 조건이다',
  '검증 로그를 추가 확인해야 한다',
]
type Attempt = { policy: number; forecast: number }
export type Confidence = {
  first?: Attempt
  retry?: Attempt
  cause?: number
  reason?: number
  consulted?: boolean
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  decision?: number
  limit?: number
  action?: number
  ground?: number
  apple?: number
  offset?: boolean
  index?: number
  roll?: number
  scale?: number
}
export type ConfidenceProps = {
  state: Confidence
  update: (patch: Confidence) => void
  reset: () => void
  version: VersionState
  resetVersion: () => void
  dispatch: DispatchState
  resetDispatch: () => void
}
const teams = ['계정', '결제']
function Result({ attempt, title, scale }: { attempt: Attempt; title: string; scale?: number }) {
  const { rows, errors, reviews, pass } = assess(attempt.policy, scale)
  return (
    <article className="j-surface">
      <strong>
        {title} · {policies[attempt.policy]}
      </strong>
      <h2>
        오전송 {errors}건 · 검토 {reviews}건
      </h2>
      <p>
        {pass ? '목표 충족' : '목표 미달'}
        {scale === undefined &&
          (attempt.forecast === (errors ? 1 : reviews > 2 ? 2 : 0) ? ' · 예상 일치' : ' · 예상 불일치')}
      </p>
      {rows.map((r) => (
        <div className="sm-row" key={r.name}>
          <span>
            {r.name}
            <br />
            <small>
              1위 {teams[r.winner]} {pct(r.p)} · 정답 {teams[r.target]}
            </small>
          </span>
          <b>{r.held ? '검토 대기' : r.wrong ? '오전송' : '일치'}</b>
        </div>
      ))}
      <small>정답은 담당자가 확인한 가상 기록입니다. 검토 대기는 정답에서 제외합니다.</small>
    </article>
  )
}
export function ConfidenceRecord({ state, reset }: Pick<ConfidenceProps, 'state' | 'reset'>) {
  if (!state.first || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/softmax">자동 전송 첫 시도부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>자동 전송 기록 · {policies[state.first.policy]}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first} />
        {state.retry && <Result title="재도전" attempt={state.retry} />}
      </div>
      <p>원인 예상 · {causes[state.cause]}</p>
      <button onClick={reset}>Softmax 실습 다시 시작</button>
    </details>
  )
}

export function ConfidencePractice({
  state,
  update,
  reset,
  version,
  resetVersion,
  dispatch,
  resetDispatch,
}: ConfidenceProps) {
  const { first, retry, stage, scale = 1 } = state
  const prior = (
    <>
      {dispatch.first && dispatch.cause !== undefined && (
        <DispatchRecord state={dispatch} reset={resetDispatch} />
      )}
      {version.first && version.cause !== undefined && <VersionRecord state={version} reset={resetVersion} />}
    </>
  )
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Form
          label={first ? '같은 다섯 건으로 비교하기' : '첫 전송 결과 확인하기'}
          submit={(get) => {
            const attempt = { policy: get('policy'), forecast: get('forecast') }
            update(first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
          }}
        >
          <strong>사용자　/　{first ? '같은 문의에 재도전' : '첫 시도'}</strong>
          <h2>확률이 높으면 바로 전송해도 될까요?</h2>
          <p>
            메모장 지원팀에서 전담 문의를 계정팀과 결제팀으로 나눕니다. 모델은 두 팀의 점수를 확률로 바꿔
            1위를 제안합니다.
          </p>
          <blockquote>
            잘못 보내는 문의는 0건이어야 합니다. 담당자는 다섯 건 중 두 건까지 검토할 수 있습니다.
          </blockquote>
          <p>
            1위 확률 ·{' '}
            {assess(0)
              .rows.map((r) => r.name + ' ' + pct(r.p))
              .join(' · ')}
          </p>
          {first && (
            <p>
              첫 선택을 복원했습니다. 메모장에서 바꾼 점수는 적용하지 않습니다. 문의와 모델을 고정하고 전송
              기준만 다시 고르세요.
            </p>
          )}
          <Options name="policy" title="어떤 기준으로 처리할까요?" items={policies} initial={first?.policy} />
          <Options name="forecast" title="결과를 예상하세요" items={forecasts} />
          {first && <Options name="reason" title="선택 근거는 무엇인가요?" items={reasons} />}
          <p>
            <small>교육용 가상 기록 · 실제 전송 없음 · 새로고침하면 기록이 사라집니다.</small>
          </p>
        </Form>
        {prior}
      </div>
    )
  if (state.cause === undefined)
    return (
      <div className="mission">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
        <p>내 예상 · {forecasts[first.forecast]}</p>
        <Form label="메모장 점수로 실험하기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="‘탈퇴 후 환불’은 왜 98.20%인데 틀렸을까요?" items={causes} />
          <p>
            메모장에서도 다음 단어의 점수를 같은 방식으로 확률로 바꿉니다. 실제 정답이 계산의 어느 단계에
            들어가는지 찾아보세요.
          </p>
        </Form>
      </div>
    )
  if (stage === 'analysis' && retry) {
    const a = assess(first.policy),
      b = assess(retry.policy)
    const delta = (n: number) => (n === 0 ? '유지' : Math.abs(n) + (n < 0 ? '건 감소' : '건 증가'))
    return (
      <div className="mission">
        <strong>분석　/　같은 점수와 다른 전송 기준</strong>
        <h2>
          오전송 {delta(b.errors - a.errors)} · 검토 {delta(b.reviews - a.reviews)}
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
          선택 근거 · {reasons[state.reason!]}
        </p>
        <h2>점수 차이만 커지면 정확해질까요?</h2>
        <p>
          재도전 기준을 유지하고 두 로짓을 같은 배수로 키웁니다. 환불의 계정팀·결제팀 점수는 [{4 * scale},
          0]입니다. 순위와 전송 건수를 비교하세요.
        </p>
        <div className="j-choices" role="group" aria-label="로짓 배율">
          {[1, 2, 4].map((n) => (
            <button key={n} aria-pressed={scale === n} onClick={() => update({ scale: n })}>
              로짓 {n}배
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <Result title="배율 실험" attempt={retry} scale={scale} />
        </div>
        <blockquote>
          배율을 올려도 다섯 건의 1위는 그대로입니다. 환불 문의에서는 틀린 팀의 확률이 더 커집니다. 실제
          정확도는 별도 검증 기록으로 확인해야 합니다.
        </blockquote>
        <Form
          label="배포 승인에 적용하기"
          submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
        >
          <Options name="decision" title="원래 점수에서 어떤 방식을 채택할까요?" items={decisions} />
          <Options name="limit" title="언제 다시 검토할까요?" items={limits} />
        </Form>
      </div>
    )
  }
  if (stage === 'transfer')
    return (
      <div className="mission">
        <Form
          label="승인 결과 확인하기"
          submit={(get) => update({ action: get('action'), ground: get('ground'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>배포 요청 두 건을 검토하세요</h2>
          <p>필수 테스트를 모두 통과한 변경만 승인할 수 있습니다. 수동 검토는 한 건까지 가능합니다.</p>
          <blockquote>
            A　승인 확률 99% · 필수 테스트 1개 실패
            <br />
            B　승인 확률 88% · 필수 테스트 모두 통과
          </blockquote>
          <Options name="action" title="어떤 기준으로 승인할까요?" items={actions} />
          <Options name="ground" title="판단 근거를 고르세요" items={grounds} />
        </Form>
      </div>
    )
  const chosen = state.decision === 0 ? first : state.decision === 1 ? retry : undefined
  return (
    <div className="mission">
      <strong>분석　/　배포 요청</strong>
      <h2>{actions[state.action!]}</h2>
      <p>선택 근거 · {grounds[state.ground!]}</p>
      <blockquote>
        {
          [
            'A 오승인 · B 검토 대기. 확률 기준만으로 필수 조건을 위반했습니다.',
            'A 차단 · B 승인. 오승인과 검토 대기 모두 0건입니다.',
            '두 건 검토 대기 · 한도를 한 건 초과했습니다.',
          ][state.action!]
        }
      </blockquote>
      <p>
        승인 확률이 높아도 필수 테스트 실패 기록은 사라지지 않습니다. 이 업무에서는 테스트 결과를 먼저
        확인합니다.
      </p>
      <h2>문의 전송 · {decisions[state.decision!]}</h2>
      <p>
        {chosen
          ? policies[chosen.policy] +
            ' · ' +
            (assess(chosen.policy).pass
              ? '다섯 건의 목표를 충족했습니다. 다른 기간의 문의로 다시 검증하세요.'
              : '기준을 적용하기 전에 오전송과 검토량을 다시 확인하세요.')
          : '자동 전송을 보류합니다.'}{' '}
        {limits[state.limit!]} 다시 판단하세요.
      </p>
      <ConfidenceRecord state={state} reset={reset} />
      {prior}
    </div>
  )
}
