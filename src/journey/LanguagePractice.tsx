import { Form, Options } from './PracticeForm'
import { TrainingRecord, type TrainingState } from './TrainingPractice'
import { OptimizationRecord, type OptimizationState } from './OptimizationPractice'
import { names, policies, periods, serve, type Attempt } from './languageData'
import { pct } from './softmaxData'

export type LanguageState = {
  first?: Attempt
  retry?: Attempt
  cause?: number
  reason?: number
  decision?: number
  action?: number
  evidence?: number
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  model?: number
  period?: number
  stale?: boolean
  consulted?: boolean
}
export type LanguageProps = {
  state: LanguageState
  update: (patch: LanguageState) => void
  reset: () => void
  training: TrainingState
  resetTraining: () => void
  optimization: OptimizationState
  resetOptimization: () => void
}
const causes = [
  '학습으로 1위 단어와 확률이 바뀐다',
  '학습을 거치면 어떤 시기에도 더 정확하다',
  '추천 기준에 따라 맞힐 기회도 줄어든다',
]
const reasons = [
  '검증 메모의 평균 손실만 낮다',
  '두 시기의 정답과 오추천, 직접 입력을 따로 확인했다',
  '추천을 끄면 오추천이 없다',
]
const decisions = ['첫 방식 유지', '재도전 방식 채택', '교체 보류 · 담당자에게 추가 평가 요청']
const actions = [
  '두 요청 모두 승인으로 자동 완성',
  '두 요청 모두 거절로 자동 완성',
  '자동 완성을 끄고 앞 문장과 함께 담당자에게 전달',
]
const evidence = [
  '두 요청의 마지막 두 단어가 같다',
  '정답을 가르는 단서가 두 토큰 밖에 있다',
  '검증 손실이 낮은 버전이면 충분하다',
]
function Result({ attempt, period }: { attempt: Attempt; period: number }) {
  const r = serve(attempt, period)
  return (
    <article className="j-surface">
      <strong>
        {periods[period]} · {r.name}
      </strong>
      <h2>
        정답 {r.hits}/4 · 오추천 {r.errors}건
      </h2>
      <p>
        {policies[attempt.policy]}
        <br />
        1위 {r.top} {pct(r.confidence)} · 직접 입력 {r.manual}건
      </p>
      <b>{r.pass ? '이 묶음 통과' : '이 묶음 미달'}</b>
    </article>
  )
}
export function LanguageRecord({ state, reset }: Pick<LanguageProps, 'state' | 'reset'>) {
  if (!state.first || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/language">추천기 첫 선택부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>추천기 교체 기록 · {names[state.first.model]}</summary>
      <p>
        {state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} · 원인 예상 · {causes[state.cause]}
      </p>
      <Result attempt={state.first} period={0} />
      {state.retry && (
        <>
          <p>재도전 · {reasons[state.reason!]}</p>
          <Result attempt={state.retry} period={0} />
        </>
      )}
      <button onClick={reset}>신경망 언어 모델 실습 다시 시작</button>
    </details>
  )
}
export function LanguagePractice({
  state,
  update,
  reset,
  training,
  resetTraining,
  optimization,
  resetOptimization,
}: LanguageProps) {
  const { first, retry, stage } = state
  const prior = (
    <>
      {training.cause !== undefined && <TrainingRecord state={training} reset={resetTraining} />}
      {optimization.cause !== undefined && (
        <OptimizationRecord state={optimization} reset={resetOptimization} />
      )}
    </>
  )
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Form
          label={first ? '같은 메모로 다시 검사하기' : '첫 추천기 검사하기'}
          submit={(get) => {
            const attempt = { model: get('model'), policy: get('policy') }
            update(first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
          }}
        >
          <strong>사용자　/　{first ? '재도전' : '첫 시도'}</strong>
          <h2>메모장의 Trigram을 신경망으로 교체할까요?</h2>
          <p>
            고객이 ‘오늘 나는’까지 썼습니다. 이어질 단어 하나를 제안하세요. 틀린 추천은 고객이 지워야 하고
            추천이 없으면 직접 입력해야 합니다.
          </p>
          <blockquote>
            시기별 네 건 중 정답 3건 이상 · 오추천 1건 이하
            <br />
            검증 메모와 다음 주 메모가 모두 통과해야 교체할 수 있습니다.
          </blockquote>
          {first ? (
            <p>첫 선택을 복원했습니다. 예상한 원인 · {causes[state.cause!]}</p>
          ) : (
            <p>
              먼저 검증 메모 네 건만 봅니다. 신경망 학습 후 버전은 앞 실습의 Adam 학습률 0.2로 네 번 갱신한
              후보입니다.
            </p>
          )}
          <Options name="model" title="추천 모델" items={names} initial={first?.model} />
          <Options name="policy" title="어떤 추천을 보여 줄까요?" items={policies} initial={first?.policy} />
          {first && <Options name="reason" title="선택 근거" items={reasons} />}
          <p>
            <small>교육용 메모와 가상 출시 기준입니다. 새로고침하면 기록이 사라집니다.</small>
          </p>
        </Form>
        {prior}
      </div>
    )
  if (state.cause === undefined)
    return (
      <div className="mission">
        <Result attempt={first} period={0} />
        <Form label="추천기 연결하기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="결과에 영향을 준 요인을 예상하세요" items={causes} />
        </Form>
      </div>
    )
  if (stage === 'analysis' && retry) {
    const fixed = { ...first, policy: retry.policy }
    return (
      <div className="mission">
        <h2>추천 기준과 모델의 영향을 나눠 보세요</h2>
        <p>
          첫 모델 {names[first.model]}에 재도전 기준을 먼저 적용하고, 그 기준을 유지한 채 {names[retry.model]}
          로 바꿉니다. 정답 수는 네 건 전체 기준입니다.
        </p>
        {periods.map((title, i) => {
          const a = serve(first, i),
            mid = serve(fixed, i),
            b = serve(retry, i)
          return (
            <section key={title}>
              <h2>
                {title} · 정답 {a.hits === b.hits ? '유지' : a.hits < b.hits ? '증가' : '감소'}
              </h2>
              <p>
                첫 시도 {a.hits}건 → 기준만 적용 {mid.hits}건 → 모델까지 적용 {b.hits}건
              </p>
              <div className="mission-pair">
                <Result attempt={first} period={i} />
                <Result attempt={retry} period={i} />
              </div>
            </section>
          )
        })}
        <p>
          선택 근거 · {reasons[state.reason!]}
          <br />
          추천을 끄면 오추천도 정답도 없습니다. 어느 한 시기의 평균 손실만으로는 출시 기준을 판정할 수
          없습니다.
        </p>
        <Form
          label="결재 문구에 적용하기"
          submit={(get) => update({ decision: get('decision'), stage: 'transfer' })}
        >
          <Options name="decision" title="두 시기를 함께 보면 어떻게 하시겠어요?" items={decisions} />
        </Form>
      </div>
    )
  }
  if (stage === 'transfer')
    return (
      <div className="mission">
        <Form
          label="결재 문구 판정하기"
          submit={(get) => update({ action: get('action'), evidence: get('evidence'), stage: 'finish' })}
        >
          <h2>결재 초안의 마지막 단어를 채워도 될까요?</h2>
          <p>
            이번 추천기도 마지막 두 단어만 봅니다. 증빙이 있으면 승인, 없으면 거절이 사내 규칙입니다. 틀린
            제안은 한 건도 허용하지 않습니다.
          </p>
          <blockquote>
            증빙이 있습니다. 처리 결과는 ___
            <br />
            증빙이 없습니다. 처리 결과는 ___
          </blockquote>
          <Options name="action" title="처리 방식" items={actions} />
          <Options name="evidence" title="판정 근거" items={evidence} />
        </Form>
      </div>
    )
  return (
    <div className="mission">
      <section className="j-surface">
        <strong>내 선택 · {actions[state.action!]}</strong>
        <h2>
          {state.action === 2 && state.evidence === 1
            ? '담당자 인계와 근거가 일치합니다'
            : '두 요청에 같은 단어를 넣으면 한 건은 틀립니다'}
        </h2>
        <p>내 근거 · {evidence[state.evidence!]}</p>
        <p>
          모델이 읽은 입력은 둘 다 ‘처리 결과는’입니다. 같은 분포에서 추첨해도 앞 문장의 증빙 여부를 반영할 수
          없습니다. 앞 문장을 확인할 수 있도록 원문을 전달하세요.
        </p>
        <h2>메모장 · {decisions[state.decision!]}</h2>
        <p>
          {state.decision === 2
            ? '교체 보류가 적절합니다.'
            : '선택한 방식이 두 시기를 모두 통과하지 못했습니다.'}{' '}
          같은 두 단어에는 항상 같은 추천이 나옵니다. 사과가 많았던 주와 바나나가 많았던 주에 동시에 세 건을
          맞힐 수 없습니다.
        </p>
      </section>
      <LanguageRecord state={state} reset={reset} />
      {prior}
    </div>
  )
}
