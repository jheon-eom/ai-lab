import { Form, Options } from './PracticeForm'
import { DispatchRecord, type DispatchState } from './DispatchPractice'
import { evaluate, plans, fmt, labels } from './embeddingData'

const forecasts = ['오배정 없이 검토 1건 이하', '오배정 발생', '검토 한도 초과']
const causes = [
  '같은 번호를 다른 단어로 읽었을 수 있다',
  '등록되지 않은 단어가 있다',
  '두 원인이 함께 있을 수 있다',
  '원문과 번호를 더 대조해야 한다',
]
const reasons = [
  '변환기와 표의 버전을 맞춘다',
  '미등록과 버전 오류를 따로 처리한다',
  '원문 확인 전에는 자동화를 보류한다',
  '기존 결과를 다시 검증한다',
]
const decisions = ['첫 방식으로 제한 운영', '재도전 방식으로 제한 운영', '배포 보류 후 사람 검토']
const limits = ['변환기나 표가 업데이트되면', '미등록이 한 건을 넘으면', '정상 번호에서 오배정이 나오면']
const actions = [
  '저장된 ID를 v2 표로 바로 읽기',
  'v1로 복원한 뒤 v2로 다시 변환하고 0번은 인계',
  '모든 기록을 사람에게 인계',
]
const grounds = [
  '번호가 범위 안에 있다',
  '버전별 단어 순서가 다르고 0번은 원문을 잃었다',
  '원본 기록을 확인할 때까지 이관을 미룬다',
]
type Attempt = { plan: number; forecast: number }
export type VersionState = {
  first?: Attempt
  retry?: Attempt
  cause?: number
  consulted?: boolean
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  reason?: number
  decision?: number
  limit?: number
  action?: number
  ground?: number
  sample?: number
  encoder?: number
  slot?: number
  model?: number
}
export type VersionProps = {
  state: VersionState
  update: (patch: VersionState) => void
  reset: () => void
  previous: DispatchState
  resetPrevious: () => void
}

function Result({ attempt, title, model }: { attempt: Attempt; title: string; model?: number }) {
  const { rows, errors, reviews, pass } = evaluate(attempt.plan, model)
  return (
    <article className="j-surface">
      <strong>
        {title} · {plans[attempt.plan]}
      </strong>
      <h2>
        오배정 {errors}건 · 검토 {reviews}건
      </h2>
      <p>
        {pass ? '목표 충족' : '목표 미달'}
        {model === undefined &&
          (attempt.forecast === (errors ? 1 : reviews > 1 ? 2 : 0) ? ' · 예상 일치' : ' · 예상 불일치')}
      </p>
      {rows.map((r) => (
        <div className="emb-case" key={r.word}>
          <span>
            {r.word} · 목표 {r.expected}
            <br />
            {attempt.plan !== 3 && (
              <small>
                ID {r.id} → {r.read} {fmt(r.x)}
              </small>
            )}
          </span>
          <b>
            {r.result} · {r.hold ? '대기' : r.error ? '오배정' : '일치'}
          </b>
        </div>
      ))}
      <small>검토 대기는 정답에서 제외합니다.</small>
    </article>
  )
}
export function VersionRecord({ state, reset }: Pick<VersionProps, 'state' | 'reset'>) {
  if (!state.first || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/embedding">변환기 선택부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>임베딩 실습 기록 · {plans[state.first.plan]}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first} />
        {state.retry && <Result title="재도전" attempt={state.retry} />}
      </div>
      <p>원인 예상 · {causes[state.cause]}</p>
      <button onClick={reset}>임베딩 실습 다시 시작</button>
    </details>
  )
}
export function VersionPractice({ state, update, reset, previous, resetPrevious }: VersionProps) {
  const { first, retry, stage, model = 1 } = state
  const prior =
    previous.first && previous.cause !== undefined ? (
      <DispatchRecord state={previous} reset={resetPrevious} />
    ) : null
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Form
          label={first ? '같은 다섯 문의 비교하기' : '첫 배정 결과 확인하기'}
          submit={(get) => {
            const attempt = { plan: get('plan'), forecast: get('forecast') }
            update(first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
          }}
        >
          <strong>사용자　/　{first ? '같은 문의에 재도전' : '첫 시도'}</strong>
          <h2>모델을 v2로 바꾼 뒤 문의가 엉뚱한 팀에 갑니다</h2>
          <p>
            메모장 지원팀은 문의 제목의 태그를 번호로 바꿔 모델에 보냅니다. 모델의 입력 표는 v2인데 변환기는
            아직 v1입니다.
          </p>
          <blockquote>
            계정·결제·환불은 전담팀, 복합·기타는 종합팀입니다. 다섯 건을 잘못 보내지 않고 사람 검토는 한 건
            이내로 줄이세요.
          </blockquote>
          <p>
            기존 분류기는 계정과 결제 표시 중 하나만 켜지면 전담팀을 고릅니다. 새 태그 ‘환불’은 두 버전 모두에
            없습니다.
          </p>
          {first && (
            <p>첫 선택을 복원했습니다. 원문과 모델 표는 고정하고 변환기와 검토 방식만 다시 고르세요.</p>
          )}
          <Options name="plan" title="어떤 방식으로 처리할까요?" items={plans} initial={first?.plan} />
          <Options name="forecast" title="결과를 예상하세요" items={forecasts} />
          {first && <Options name="reason" title="선택 근거는 무엇인가요?" items={reasons} />}
          <p>
            <small>교육용 가상 입력 · 외부 모델 호출 없음 · 새로고침하면 기록이 사라집니다.</small>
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
          내 예상 · {forecasts[first.forecast]}
          <br />두 값은 [계정, 결제] 표시입니다. 0번은 [0, 0]으로 처리합니다.
        </p>
        <Form label="메모장에서 번호 추적하기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="기존 배정 오류의 원인은 무엇일까요?" items={causes} />
          <p>
            같은 서비스의 메모장도 단어를 번호로 바꿉니다. 더 작은 어휘로 번호가 어느 행을 가리키는지
            추적하세요.
          </p>
        </Form>
      </div>
    )
  if (stage === 'analysis' && retry) {
    const a = evaluate(first.plan),
      b = evaluate(retry.plan)
    const delta = (n: number) => (n === 0 ? '유지' : Math.abs(n) + (n < 0 ? '건 감소' : '건 증가'))
    return (
      <div className="mission">
        <strong>분석　/　모델 표 v2 고정</strong>
        <h2>
          오배정 {delta(b.errors - a.errors)} · 검토 {delta(b.reviews - a.reviews)}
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
        <h2>이번에는 모델 표만 바꿔 보세요</h2>
        <p>
          재도전 방식을 고정합니다. 문의용 표의 각 행은 [계정, 결제]를 나타내도록 직접 정했습니다. 앞서 살펴본
          메모용 표와는 별개입니다.
        </p>
        {labels.map((words, i) => (
          <p key={i}>
            v{i + 1} · 0번부터 {words.join(' → ')}
          </p>
        ))}
        <div className="j-choices" role="group" aria-label="모델 입력 표">
          {labels.map((_, i) => (
            <button key={i} aria-pressed={i === model} onClick={() => update({ model: i })}>
              모델 표 v{i + 1}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <Result title={'표 v' + (model + 1)} attempt={retry} model={model} />
        </div>
        <blockquote>
          {retry.plan === 3
            ? '모두 인계하면 모델 표를 사용하지 않습니다.'
            : '등록된 태그의 번호가 어긋나면 다른 행을 읽습니다. 환불은 어느 쪽에서도 0번이므로 버전만 바꿔서는 해결되지 않습니다.'}
        </blockquote>
        <Form
          label="보관 기록 이관하기"
          submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
        >
          <Options name="decision" title="운영 모델 v2에서 어떻게 할까요?" items={decisions} />
          <Options name="limit" title="언제 다시 검토할까요?" items={limits} />
        </Form>
      </div>
    )
  }
  if (stage === 'transfer')
    return (
      <div className="mission">
        <Form
          label="이관 결과 확인하기"
          submit={(get) => update({ action: get('action'), ground: get('ground'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>상품 기록 세 건을 새 검색기로 옮기세요</h2>
          <p>
            원문 없이 v1 번호 [1, 2, 0]만 남았습니다. 상품을 잘못 연결하면 안 됩니다. 보관 담당자는 한 건만
            확인할 수 있습니다.
          </p>
          <blockquote>
            v1　0 미등록 · 1 키보드 · 2 마우스
            <br />
            v2　0 미등록 · 1 마우스 · 2 키보드
          </blockquote>
          <Options name="action" title="어떻게 이관할까요?" items={actions} />
          <Options name="ground" title="판단 근거는 무엇인가요?" items={grounds} />
        </Form>
      </div>
    )
  const chosen = state.decision === 0 ? first : state.decision === 1 ? retry : undefined
  const outcome = chosen && evaluate(chosen.plan)
  return (
    <div className="mission">
      <strong>분석　/　상품 기록 이관</strong>
      <h2>{actions[state.action!]}</h2>
      <p>선택 근거 · {grounds[state.ground!]}</p>
      <blockquote>
        {
          [
            '잘못 연결한 상품 2건 · 미등록 1건 미해결',
            '키보드 1 → 2 · 마우스 2 → 1 · 미등록 1건 인계',
            '3건 인계 · 검토 한도 2건 초과',
          ][state.action!]
        }
      </blockquote>
      <p>0번에는 원래 상품명이 남지 않습니다. 원본을 확인할 수 없다면 미확정으로 남겨 두세요.</p>
      <h2>문의 배정 · {decisions[state.decision!]}</h2>
      <p>
        {chosen && outcome
          ? plans[chosen.plan] +
            ' · ' +
            (outcome.pass
              ? '이번 다섯 건의 목표를 충족했습니다.'
              : '운영 전 오배정과 검토 한도를 다시 확인하세요.')
          : '자동 배정을 보류합니다.'}{' '}
        {limits[state.limit!]} 다시 판단하세요.
      </p>
      <VersionRecord state={state} reset={reset} />
      {prior}
    </div>
  )
}
