import { Form, Options } from './PracticeForm'
import { devices, duration } from './matrixData'
import { TriageRecord, type Triage } from './Triage'

const sizes = [1, 8, 32]
const plans = ['한 건씩 바로 처리', '8건씩 묶어서 처리', '32건을 한 번에 처리', '자동 추천을 끄고 직접 입력']
const forecasts = ['두 시간 목표 모두 충족', '첫 응답만 충족', '전체 완료만 충족', '자동 처리 보류']
const causes = [
  '묶음마다 준비 시간이 든다',
  '같이 처리한 결과는 동시에 도착한다',
  '묶음이 커지면 토큰도 줄어든다',
  '실제 장비 기록이 더 필요하다',
]
const reasons = [
  '첫 응답과 전체 완료를 함께 확인했다',
  '처리량만 비교했다',
  '운영 환경과 차이가 있어 적용을 미룬다',
]
const decisions = [
  '첫 방식으로 시험 운영',
  '재도전 방식으로 시험 운영',
  '운영 데이터로 추가 검증',
  '자동 추천 중단',
]
const limits = [
  '첫 응답이 10칸을 넘으면',
  '전체 완료가 45칸을 넘으면',
  '입력 순서가 달라지거나 추천이 바뀌면',
]
const grounds = [
  '모든 결과가 납기 안에 있어야 한다',
  '첫 결과가 가장 빨라야 한다',
  '묶음이 클수록 토큰이 적다',
  '분류 품질을 확인할 때까지 보류한다',
]

type Attempt = { plan: number; forecast: number }
export type Batch = {
  first?: Attempt
  consulted?: boolean
  cause?: number
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  retry?: Attempt
  reason?: number
  decision?: number
  limit?: number
  night?: number
  ground?: number
  index?: number
  weight?: number
  saved?: boolean
  swapped?: boolean
}
export type BatchProps = {
  state: Batch
  update: (patch: Batch) => void
  reset: () => void
  triage: Triage
  resetTriage: () => void
}

// Each batch finishes together. The next one starts after the previous batch returns.
function run(plan: number, count = 32) {
  const size = sizes[plan]
  if (!size) return null
  const first = duration(size, devices[1])
  const groups = count / size
  const total = first * groups
  const outcome = first > 10 ? 2 : total > 45 ? 1 : 0
  return { size, first, total, groups, outcome, tokens: count * (2 + 1) }
}
export function NightRecord({ plan }: { plan: number }) {
  const result = run(plan, 64)
  return (
    <div className="j-output">
      지난 야간 문의 64건 · {result
        ? `${result.size}건씩 처리해 ${result.total}칸 소요 · ${result.total <= 30 ? '납기 충족' : '납기 초과'}`
        : '담당자 인계 · 처리 시간 미측정'}
      <br />
      이번에는 시간을 재기 전에 네 가지 유형이 올바른 팀에 도착하는지 확인합니다.
    </div>
  )
}

function Result({ attempt, title }: { attempt: Attempt; title: string }) {
  const result = run(attempt.plan)
  return (
    <article className="j-surface">
      <strong>
        {title} · {plans[attempt.plan]}
      </strong>
      <h2>{forecasts[result?.outcome ?? 3]}</h2>
      {result ? (
        <>
          <div className="mx-score">
            <b>첫 응답</b>
            <strong>
              {result.first}칸 / 10칸 {result.first <= 10 ? '통과' : '초과'}
            </strong>
          </div>
          <div className="mx-score">
            <b>전체 완료</b>
            <strong>
              {result.total}칸 / 45칸 {result.total <= 45 ? '통과' : '초과'}
            </strong>
          </div>
          <p>
            묶음당 {result.first}칸 × {result.groups}회<br />
            입력 64 + 출력 32 = {result.tokens}토큰
          </p>
        </>
      ) : (
        <p>자동 처리 0토큰 · 직접 입력 시간은 측정하지 않아 비교를 보류합니다.</p>
      )}
      <small>
        내 예상 · {forecasts[attempt.forecast]} ·{' '}
        {attempt.forecast === (result?.outcome ?? 3) ? '일치' : '불일치'}
      </small>
    </article>
  )
}

export function BatchRecord({ state, reset }: Pick<BatchProps, 'state' | 'reset'>) {
  if (!state.first || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/matrix">실시간 추천 첫 시도부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>실시간 추천 기록 · {plans[state.first.plan]}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first} />
        {state.retry && <Result title="재도전" attempt={state.retry} />}
      </div>
      <p>원인 예상 · {causes[state.cause]}</p>
      <button onClick={reset}>행렬 실습 다시 시작</button>
    </details>
  )
}

export function BatchPractice({ state, update, reset, triage, resetTriage }: BatchProps) {
  const { first, retry, stage } = state
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Form
          label={first ? '같은 32건으로 비교하기' : '첫 처리 결과 확인하기'}
          submit={(get) => {
            const attempt = { plan: get('batch'), forecast: get('forecast') }
            update(first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
          }}
        >
          <strong>사용자　/　{first ? '같은 요청에 재도전' : '첫 시도'}</strong>
          <h2>32명이 동시에 메모를 쓰기 시작했습니다</h2>
          <p>
            세 후보를 채점해 다음 단어를 추천합니다. 한 묶음의 결과가 모두 도착하면 다음 묶음을 시작합니다.
          </p>
          <blockquote>첫 추천은 10칸 안에, 마지막 추천은 45칸 안에 보여 주세요.</blockquote>
          <p>
            가상 GPU 한 대를 사용합니다. 시간은 교육용 단위인 칸으로, 사용량은 메모당 입력 2토큰과 출력
            1토큰으로 셉니다. 캐시와 재시도는 없습니다.
          </p>
          {first && (
            <p>
              첫 방식을 복원했습니다. 메모와 장치, 후보별 점수는 고정합니다. 개발 중 바꾼 가중치와 입력 순서는
              이 비교에 반영하지 않습니다.
            </p>
          )}
          <Options name="batch" title="요청을 어떻게 처리할까요?" items={plans} initial={first?.plan} />
          <Options name="forecast" title="결과를 예상하세요" items={forecasts} />
          {first && <Options name="reason" title="선택 근거는 무엇인가요?" items={reasons} />}
          <p>
            <small>가상 실행 기록입니다. 새로고침하면 선택 기록이 사라집니다.</small>
          </p>
        </Form>
        {triage.first && <TriageRecord state={triage} reset={resetTriage} />}
      </div>
    )
  if (state.cause === undefined)
    return (
      <div className="mission">
        <Result attempt={first} title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} />
        <Form label="세 후보의 계산 살펴보기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="처리 방식에 따라 결과가 달라지는 이유는 무엇일까요?" items={causes} />
          <p>메모 한 건에서 세 점수를 구하는 과정을 따라가며, 어떤 계산을 동시에 할 수 있는지 확인하세요.</p>
        </Form>
      </div>
    )
  if (stage === 'analysis' && retry) {
    const a = run(first.plan),
      b = run(retry.plan)
    const change = (n: number) => (n === 0 ? '유지' : Math.abs(n) + (n < 0 ? '칸 단축' : '칸 증가'))
    return (
      <div className="mission">
        <strong>분석　/　실시간 메모 32건</strong>
        <h2>
          {a && b
            ? '첫 응답 ' + change(b.first - a.first) + ' · 전체 완료 ' + change(b.total - a.total)
            : '직접 입력 포함 · 시간 비교 보류'}
        </h2>
        <div className="mission-pair">
          <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
          <Result title="재도전" attempt={retry} />
        </div>
        <p>
          원인 예상 · {causes[state.cause]}
          <br />
          재도전 근거 · {reasons[state.reason!]}
        </p>
        <blockquote>
          묶음이 크면 준비 횟수는 줄지만 첫 결과도 묶음 전체를 기다립니다. 자동 처리 세 방식은 모두
          96토큰입니다. 토큰 단가가 같다면 토큰 요금도 같습니다.
        </blockquote>
        <Form
          label="야간 업무에 적용하기"
          submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
        >
          <Options name="decision" title="실시간 추천을 어떻게 운영할까요?" items={decisions} />
          <Options name="limit" title="언제 다시 판단할까요?" items={limits} />
        </Form>
      </div>
    )
  }
  if (stage === 'transfer')
    return (
      <div className="mission">
        <Form
          label="야간 처리 검증하기"
          submit={(get) => update({ night: get('night'), ground: get('ground'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>밤사이 문의 64건에 담당 부서를 붙이세요</h2>
          <blockquote>첫 응답 제한은 없습니다. 30칸 안에 모두 처리해야 합니다.</blockquote>
          <p>
            세 부서를 채점합니다. 요청은 모두 준비됐고 장치와 토큰 가정은 같습니다. 한 묶음에 1건이면 9칸,
            8건이면 10칸, 32건이면 14칸이 걸립니다.
          </p>
          <Options
            name="night"
            title="어떻게 처리할까요?"
            items={[...plans.slice(0, 2), '32건씩 두 번 처리', '자동 분류 보류 후 담당자에게 인계']}
          />
          <Options name="ground" title="결정에 사용한 근거는 무엇인가요?" items={grounds} />
        </Form>
      </div>
    )
  const night = run(state.night!, 64)
  const chosen = state.decision === 0 ? first : state.decision === 1 ? retry : undefined
  const operating = chosen && run(chosen.plan)
  return (
    <div className="mission">
      <strong>분석　/　야간 문의 64건</strong>
      <h2>
        {night
          ? (night.total <= 30 ? '납기 충족' : '납기 초과') + ' · 전체 ' + night.total + '칸'
          : '담당자 인계 · 납기 판정 보류'}
      </h2>
      <p>
        {night
          ? night.size + '건씩 ' + night.groups + '회 × ' + night.first + '칸 · ' + night.tokens + '토큰'
          : '자동 처리 0토큰 · 담당자의 처리 시간을 따로 확인하세요.'}
      </p>
      <p>선택 근거 · {grounds[state.ground!]}</p>
      <blockquote>
        32건씩 두 번이면 28칸입니다. 자동 처리 방식마다 총 192토큰으로 같습니다. 기한을 지켜도 부서 분류가
        맞는지는 별도 검증이 필요합니다.
      </blockquote>
      <h2>실시간 추천 · {decisions[state.decision!]}</h2>
      <p>
        {!operating
          ? '자동 적용을 보류합니다.'
          : operating.outcome === 0
            ? '두 시간 목표를 충족했습니다. 실제 도착 간격과 대기 시간도 측정하세요.'
            : '목표를 놓쳤습니다. 시험 운영 전에 묶음 크기를 재검토하세요.'}{' '}
        {limits[state.limit!]} 다시 판단하세요.
      </p>
      <BatchRecord state={state} reset={reset} />
      {triage.first && <TriageRecord state={triage} reset={resetTriage} />}
    </div>
  )
}
