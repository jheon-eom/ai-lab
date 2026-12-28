import { Form, Options } from './PracticeForm'
import { cases, predict, type Settings } from './neuronData'

const strategies = [
  '현재 기준 3점 유지',
  '모든 문의의 기준을 2점으로 낮추기',
  '접수 기록에서 반복 여부를 다시 읽고 3점 유지',
  '자동 분류를 끄고 네 건 모두 담당자에게 인계',
]
const forecasts = [
  '누락과 오탐 없이 자동 분류',
  '긴급 누락 또는 일반 오탐 발생',
  '사람의 검토가 필요해 판정 보류',
]
const causes = ['긴급 기준이 너무 높다', '반복 신고가 입력에서 빠졌다', '원문과 입력을 더 대조해야 한다']
const reasons = [
  '모든 사례에 같은 기준이 적용된다',
  '빠진 단서만 복구하면 다른 점수는 유지된다',
  '자동 분류의 근거가 부족하다',
]
const decisions = ['첫 방식을 시험 운영', '재도전 방식을 시험 운영', '추가 검증까지 담당자에게 인계']
const limits = [
  '긴급 누락이 한 건이라도 생기면',
  '일반 문의가 긴급으로 올라가면',
  '접수 기록을 확인할 수 없으면',
]
const actions = [
  '알림 기준을 1점으로 낮춘다',
  '전송 순서를 고치고 두 건을 다시 검사한다',
  '자동 알림을 보류하고 결제팀에 넘긴다',
]
const grounds = [
  '첫 번째 결제 실패만 잡으면 된다',
  '두 기록에서 첫째 값과 둘째 값이 뒤바뀌었다',
  '전송 규격을 확인할 때까지 직접 검토가 필요하다',
]
const tickets = [
  { name: 'A · 전체 접속 불가, 두 번째 신고', outage: 1, repeat: 0, reported: 1, urgent: true },
  { name: 'B · 전체 접속 불가, 첫 신고', outage: 1, repeat: 0, reported: 0, urgent: false },
  { name: 'C · 전체 저장 불가, 반복 신고', outage: 1, repeat: 1, reported: 1, urgent: true },
  { name: 'D · 개인 설정 문의, 반복 신고', outage: 0, repeat: 1, reported: 1, urgent: false },
]

type Attempt = { strategy: number; forecast: number }
export type Triage = {
  first?: Attempt
  consulted?: boolean
  cause?: number
  settings?: Settings
  checked?: Settings
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  retry?: Attempt
  reason?: number
  decision?: number
  limit?: number
  action?: number
  ground?: number
}
type Props = { state: Triage; update: (patch: Triage) => void; reset: () => void }

function evaluate({ strategy }: Attempt) {
  const threshold = strategy === 1 ? 2 : 3
  const rows = tickets.map((t) => {
    const repeat = strategy === 2 ? t.reported : t.repeat
    const score = 2 * t.outage + repeat
    const result = strategy === 3 ? '인계' : score >= threshold ? '긴급' : '일반'
    return {
      ...t,
      score,
      repeat,
      result,
      verdict:
        result === '인계'
          ? '대기'
          : result === (t.urgent ? '긴급' : '일반')
            ? '일치'
            : t.urgent
              ? '누락'
              : '오탐',
    }
  })
  const count = (label: string) => rows.filter((r) => r.verdict === label).length
  const errors = count('누락') + count('오탐')
  const summary =
    strategy === 3 ? '4건 인계 · 채점 보류' : `긴급 누락 ${count('누락')}건 · 일반 오탐 ${count('오탐')}건`
  return { rows, summary, errors, outcome: strategy === 3 ? 2 : errors ? 1 : 0 }
}

function Result({ attempt, title }: { attempt: Attempt; title: string }) {
  const { rows, summary, outcome } = evaluate(attempt)
  return (
    <article className="j-surface">
      <strong>
        {title} · {strategies[attempt.strategy]}
      </strong>
      <h2>{summary}</h2>
      <small>
        예상과 {outcome === attempt.forecast ? '일치' : '불일치'} · {forecasts[attempt.forecast]}
      </small>
      {rows.map((r) => (
        <div className="nn-case" key={r.name}>
          <b>{r.name}</b>
          <br />
          {attempt.strategy !== 3 && (
            <small>
              2 × {r.outage} + {r.repeat} = {r.score}점 →{' '}
            </small>
          )}
          {r.result} · {r.verdict}
        </div>
      ))}
    </article>
  )
}

export function TriageRecord({ state, reset }: Pick<Props, 'state' | 'reset'>) {
  if (!state.first || state.cause === undefined)
    return (
      <div className="mission">
        <a href="#lab/neuron">긴급 문의 첫 시도부터 시작하기</a>
      </div>
    )
  return (
    <details className="mission">
      <summary>긴급 문의 기록 · {evaluate(state.first).summary}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first} />
        {state.retry && <Result title="재도전" attempt={state.retry} />}
      </div>
      {state.cause !== undefined && <p>원인 예상 · {causes[state.cause]}</p>}
      <button onClick={reset}>뉴런 실습 다시 시작</button>
    </details>
  )
}

export function TriagePractice({ state, update, reset }: Props) {
  const { first, retry, stage, checked: settings } = state
  const adopted = state.decision === 0 ? first : state.decision === 1 ? retry : undefined
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Form
          label={first ? '같은 네 건으로 비교하기' : '첫 분류 확인하기'}
          submit={(get) => {
            const attempt = { strategy: get('strategy'), forecast: get('forecast') }
            update(first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
          }}
        >
          <strong>사용자　/　{first ? '같은 문의에 재도전' : '첫 시도'}</strong>
          <h2>긴급 신고 한 건이 일반 문의로 들어왔습니다</h2>
          <blockquote>“팀 전체가 접속할 수 없어요. 벌써 두 번째 신고입니다.”</blockquote>
          <p>
            메모장 지원팀은 전체 장애가 반복될 때만 긴급으로 처리합니다. 네 건에서 긴급 누락과 일반 오탐을
            모두 피하세요.
          </p>
          <p>
            전체 장애는 2점, 반복 신고는 1점입니다. 현재 3점 이상이면 긴급입니다. 이 문의는 2점으로
            접수됐습니다.
          </p>
          {first && (
            <p>
              첫 선택을 복원했습니다. 메모장의 가중치는 문의 분류기에 반영되지 않습니다. 같은 원문과 가중치로
              처리 방법만 다시 고르세요.
            </p>
          )}
          <Options name="strategy" title="어떻게 처리할까요?" items={strategies} initial={first?.strategy} />
          <Options name="forecast" title="네 건의 결과를 예상하세요" items={forecasts} />
          {first && <Options name="reason" title="판단 근거는 무엇인가요?" items={reasons} />}
          <small>교육용 가상 기록 · 외부 모델 호출 없음 · 새로고침하면 기록이 사라집니다.</small>
        </Form>
      </div>
    )
  if (state.cause === undefined)
    return (
      <div className="mission">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
        <Form label="메모장 뉴런으로 확인하기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="처음 A가 2점에 그친 이유는 무엇일까요?" items={causes} />
          <p>
            메모장 추천도 두 단서를 하나의 점수로 합칩니다. 입력 하나를 바꿀 때와 기준을 옮길 때 어떤 사례가
            달라지는지 살펴보세요.
          </p>
        </Form>
      </div>
    )
  if (stage === 'analysis' && retry) {
    const before = evaluate(first)
    const after = evaluate(retry)
    const delta = after.errors - before.errors
    return (
      <div className="mission">
        <strong>분석　/　같은 문의 네 건</strong>
        <h2>
          {before.outcome === 2 || after.outcome === 2
            ? '인계 결과 대기 · 자동 판정 비교 보류'
            : delta === 0
              ? '오류 수 유지'
              : delta < 0
                ? '개선 · 오류 감소'
                : '악화 · 오류 증가'}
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
          A와 B는 모두 2점이었습니다. 기준을 낮추면 B도 긴급이 됩니다. A의 반복 신고만 0에서 1로 복구하면 A만
          3점이 됩니다.
        </blockquote>
        <Form
          label="결제 알림에 적용하기"
          submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
        >
          <Options name="decision" title="어느 방식을 쓸까요?" items={decisions} />
          <Options name="limit" title="언제 다시 판단할까요?" items={limits} />
        </Form>
      </div>
    )
  }
  if (stage === 'transfer')
    return (
      <div className="mission">
        <Form
          label="두 알림 검증하기"
          submit={(get) => update({ action: get('action'), ground: get('ground'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>실패한 결제에만 알림을 보내세요</h2>
          <p>
            입력 순서는 [결제 실패, 재시도]입니다. 첫 값에 2를 곱하고 둘째 값을 더해 2점 이상이면 알립니다.
            가중치는 고정입니다.
          </p>
          <blockquote>
            첫 결제 실패 · 수신 [0, 1] → 1점
            <br />
            재시도 성공 · 수신 [1, 0] → 2점
          </blockquote>
          <Options name="action" title="무엇을 바꿀까요?" items={actions} />
          <Options name="ground" title="그렇게 판단한 이유는요?" items={grounds} />
        </Form>
      </div>
    )
  return (
    <div className="mission">
      <strong>분석　/　결제 알림</strong>
      <h2>{actions[state.action!]}</h2>
      <p>선택 근거 · {grounds[state.ground!]}</p>
      <blockquote>
        {
          [
            '실패와 성공 모두 알림 · 누락 0건, 오탐 1건',
            '실패 [1, 0] → 2점, 성공 [0, 1] → 1점 · 누락 0건, 오탐 0건',
            '두 건 인계 · 결제팀의 규격 확인 전까지 채점 보류',
          ][state.action!]
        }
      </blockquote>
      <p>
        {state.ground === 0 && '성공한 결제의 오탐도 확인하세요. '}두 값이 뒤바뀌었습니다. 기준을 낮추기 전에
        원문과 입력 순서를 대조하세요.
      </p>
      <h2>긴급 문의 · {decisions[state.decision!]}</h2>
      <p>
        {!adopted || adopted.strategy === 3
          ? '검토가 끝날 때까지 자동 분류를 보류합니다.'
          : evaluate(adopted).errors
            ? '오류가 남아 있어 시험 운영 전에 수정이 필요합니다.'
            : '네 건을 통과했습니다. 별도 문의에서도 검증하세요.'}{' '}
        {limits[state.limit!]} 다시 판단하세요.
      </p>
      {settings && (
        <p>
          재도전 직전 메모장 검사 · 가중치 [{settings.timeWeight}, {settings.historyWeight}], 편향 {settings.bias} ·{' '}
          {cases.filter((row) => predict({ ...settings, ...row }).result === row.expected).length}/4 통과
        </p>
      )}
      <TriageRecord state={state} reset={reset} />
    </div>
  )
}
