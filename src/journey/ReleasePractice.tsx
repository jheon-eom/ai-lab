import { Form, Options } from './PracticeForm'
import { Sampling } from './Sampling'
import type { StepState } from './Steps'
import { routes, url } from './routes'

const plans = [
  '한 번만 요청',
  '두 번 요청',
  '세 번 요청',
  '네 번 요청',
  '최대 네 번 · 첫 중복에서 중단',
  'AI를 쓰지 않고 작성자에게 인계',
]
const forecasts = ['유효 초안 없음', '유효 초안 1개', '유효 초안 2개 이상', '사람이 작성할 때까지 대기']
const hypotheses = [
  '한 번만 뽑아서 대안이 없다',
  '같은 단어가 다시 뽑힐 수 있다',
  '표현이 달라도 변경 내역과 어긋날 수 있다',
  '생성 대신 사람에게 맡겼다',
]
const reasons = [
  '서로 다른 문구를 더 확보한다',
  '중복에 쓰는 출력을 줄인다',
  '첫 전략이 이미 충분하다',
  '사람이 확인할 때까지 보류한다',
]
const actions = ['첫 방식 채택', '재도전 방식 채택', '초안 수정 후 다시 검토', '자동 생성을 끄고 담당자에게 인계']
const limits = ['출력 예산이 줄어들면', '검증할 변경 목록이 없으면', '사실과 다른 문장이 한 번이라도 나오면']
const candidates = [
  '메모 검색에 날짜 필터를 추가했습니다.',
  '메모 검색에 날짜 필터를 추가했습니다.',
  '메모 검색에 음성 입력을 추가했습니다.',
  '날짜로 메모 검색 결과를 좁혀보세요.',
]
const request = '메모 검색 날짜 필터 추가'
const testNames = ['rejectsEmptyMemo', 'rejectsEmptyMemo', 'acceptsEmptyMemo', 'blocksBlankMemo']
const testChoices = [
  '첫 이름만 받고 종료',
  '두 번째가 중복이면 중단',
  '최대 네 번 생성한 뒤 실제 동작과 대조',
  '생성하지 않고 개발자에게 인계',
]
const priorities = ['최소 출력으로 한 개만 확보한다', '서로 다른 이름 두 개가 필요하다', '동작을 먼저 확인해야 한다']
type Plan = { strategy: number; forecast: number }
type Attempt = Plan & { pick: number }
export type Release = {
  consulted?: boolean
  pending?: Plan
  first?: Attempt
  cause?: number
  stage?: 'retry' | 'pick' | 'analysis' | 'transfer' | 'finish'
  retry?: Attempt
  reason?: number
  decision?: number
  limit?: number
  transfer?: number
  priority?: number
}
type Props = { state: Release; update: (patch: Release) => void }
const count = (text: string) => text.split(' ').length
function generate(strategy: number) {
  const lines: string[] = []
  const maxCalls = [1, 2, 3, 4, 4, 0][strategy]
  for (const text of candidates.slice(0, maxCalls)) {
    const repeated = lines.includes(text)
    lines.push(text)
    if (strategy === 4 && repeated) break
  }
  const unique = [...new Set(lines)]
  const valid = unique.filter((text) => !text.includes('음성'))
  const input = lines.length * count(request)
  const output = lines.reduce((sum, line) => sum + count(line), 0)
  return { lines, valid, input, output, duplicates: lines.length - unique.length, errors: unique.length - valid.length }
}
function Result({ attempt, title }: { attempt: Attempt; title: string }) {
  const { lines, valid, input, output, duplicates, errors } = generate(attempt.strategy)
  const selected = lines[attempt.pick]
  return (
    <article className="j-surface">
      <strong>{title}</strong>
      <h2>{plans[attempt.strategy]}</h2>
      <small>예상 · {forecasts[attempt.forecast]}</small>
      <blockquote>{selected ?? (lines.length ? '게시 보류' : '작성자 확인 대기')}</blockquote>
      {selected && (
        <p>{valid.includes(selected) ? '변경 목록과 일치' : '게시 보류 · 음성 입력은 이번 배포에 없습니다.'}</p>
      )}
      <b>
        생성 {lines.length}개 · 중복 {duplicates}개 · 사실 오류 {errors}개
      </b>
      <p>
        유효 초안 {valid.length}개 / 목표 2개
        <br />
        입력 {input} + 출력 {output} = 총 {input + output}토큰
      </p>
      {lines.length > 0 && (
        <details>
          <summary>요청별 기록 보기</summary>
          {lines.map((line, i) => (
            <p key={i}>
              {i + 1}회 · 입력 {count(request)} / 출력 {count(line)}
              <br />
              {line} · {lines.indexOf(line) !== i ? '중복' : valid.includes(line) ? '유효' : '사실 오류'}
            </p>
          ))}
        </details>
      )}
    </article>
  )
}
function Request({ state, update }: Props) {
  const retry = !!state.first
  return (
    <Form
      label="생성 결과 확인하기"
      submit={(get) =>
        update({
          pending: { strategy: get('strategy'), forecast: get('forecast') },
          reason: retry ? get('reason') : undefined,
          stage: retry ? 'pick' : undefined,
        })
      }
    >
      <strong>사용자　/　{retry ? '같은 변경 내역으로 재도전' : '첫 시도'}</strong>
      <h2>릴리스 노트에 쓸 문구를 골라 주세요</h2>
      <blockquote>{request}</blockquote>
      <p>
        검토용으로 사실에 맞는 서로 다른 문구 두 개를 확보하고 게시할 한 개를 고르세요. 출력 예산은 20토큰입니다.
        확인되지 않은 기능을 안내하면 안 됩니다.
      </p>
      {retry && <p>첫 전략을 복원했습니다. 같은 모델과 난수 순서에서 요청 횟수나 중단 조건을 바꿔 보세요.</p>}
      <Options name="strategy" items={plans} initial={state.first?.strategy} title="어디서 생성을 멈출까요?" />
      <Options name="forecast" items={forecasts} title="중복과 사실 오류를 제외하면 몇 개가 남을까요?" />
      {retry && <Options name="reason" items={reasons} title="전략을 고른 이유는 무엇인가요?" />}
      <p>
        <small>
          교육용 가상 기록 · 공백 기준으로 매회 입력 5토큰을 다시 보내고 5토큰을 생성합니다. 새로고침하면 기록이
          사라집니다.
        </small>
      </p>
    </Form>
  )
}
function Pick({ state, update }: Props) {
  const plan = state.pending!
  const { lines, output } = generate(plan.strategy)
  const retry = !!state.first
  return (
    <Form
      label={retry ? '두 전략 비교하기' : '샘플링 원리 구현하기'}
      submit={(get) => {
        const attempt = { ...plan, pick: get('pick') }
        update(
          retry
            ? { pending: undefined, retry: attempt, stage: 'analysis' }
            : { pending: undefined, first: attempt, cause: get('cause') },
        )
      }}
    >
      <strong>사용자　/　{plans[plan.strategy]}</strong>
      <h2>
        출력 {output} / 20토큰 · {lines.length}회 생성
      </h2>
      <p>내 예상 · {forecasts[plan.forecast]}</p>
      <blockquote>
        배포 승인 목록
        <br />
        날짜별 메모 검색 · 이번 버전 포함
        <br />
        음성 입력 · 다음 버전 검토 중
      </blockquote>
      {lines.length ? (
        <Options
          name="pick"
          title="승인 목록과 대조해 한 문구를 고르세요"
          items={[...lines.map((text, i) => i + 1 + '안 · ' + text), '게시 보류']}
        />
      ) : (
        <p>모델을 호출하지 않았습니다. 작성자가 검토할 때까지 게시를 보류합니다.</p>
      )}
      {!retry && <Options name="cause" title="결과에 영향을 준 조건은 무엇일까요?" items={hypotheses} />}
    </Form>
  )
}
function Analysis({ state, update }: Props) {
  const first = state.first!,
    retry = state.retry!
  const a = generate(first.strategy),
    b = generate(retry.strategy)
  const change = b.valid.length - a.valid.length
  return (
    <Form
      label="새 업무 받기"
      submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
    >
      <strong>분석　/　동일 모델 · 같은 변경 내역과 난수 순서</strong>
      <h2>
        유효 초안 수 ·{' '}
        {!a.lines.length || !b.lines.length ? '인계 결과 대기' : change > 0 ? '개선' : change < 0 ? '악화' : '유지'}
      </h2>
      <p>
        첫 가설 · {hypotheses[state.cause!]}
        <br />
        재도전 이유 · {reasons[state.reason!]}
      </p>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={first} />
        <Result title="재도전" attempt={retry} />
      </div>
      <p>
        같은 문장은 한 번만 세고 승인 목록에 없는 기능은 제외했습니다. 제외한 문구의 출력도 예산에 포함합니다. 한 번의
        예시로 다음 요청의 성공을 보장할 수 없습니다.
      </p>
      <small>단가와 사람의 검토 시간은 미측정입니다. 메모장 생성 방식 비교는 이 사용량에 포함하지 않습니다.</small>
      <Options name="decision" items={actions} title="어떤 방식을 쓸까요?" />
      <Options name="limit" items={limits} title="언제 다시 검토할까요?" />
    </Form>
  )
}
function Transfer({ update }: Pick<Props, 'update'>) {
  return (
    <Form
      label="테스트 이름 검증하기"
      submit={(get) => update({ transfer: get('transfer'), priority: get('priority'), stage: 'finish' })}
    >
      <strong>사용자　/　새 업무</strong>
      <h2>빈 메모 저장을 거부하는 테스트에 이름을 붙이세요</h2>
      <p>
        빈 문자열과 공백만 있는 입력 모두 저장을 거부합니다. 동작에 맞는 서로 다른 영문 이름 두 개가 필요합니다. 이름
        하나를 1토큰으로 가정하고 최대 4토큰을 쓸 수 있습니다.
      </p>
      <Options name="transfer" items={testChoices} title="후보를 어떻게 확보할까요?" />
      <Options name="priority" items={priorities} title="무엇을 우선했나요?" />
    </Form>
  )
}
function Finish({ state }: { state: Release }) {
  const lines = testNames.slice(0, [1, 2, 4, 0][state.transfer!])
  const valid = [...new Set(lines)].filter((name) => name !== 'acceptsEmptyMemo')
  const adopted = [state.first, state.retry][state.decision!]
  const result = adopted && generate(adopted.strategy)
  return (
    <>
      <strong>분석　/　테스트 이름 판정</strong>
      <h2>
        유효 후보 {valid.length}개 · 출력 {lines.length} / 4토큰
      </h2>
      <p>내 기준 · {priorities[state.priority!]}</p>
      {lines.map((name, i) => (
        <p key={i}>
          <code>{name}</code>　
          {lines.indexOf(name) !== i
            ? '중복'
            : valid.includes(name)
              ? '동작 일치'
              : '제외 · 저장을 허용한다는 뜻입니다.'}
        </p>
      ))}
      <blockquote>
        {!lines.length
          ? '담당자 확인 대기 · 생성하지 않았습니다.'
          : valid.length === 2
            ? '두 후보를 확보했습니다. 실제 테스트 코드에서 두 입력이 모두 거부되는지 확인하세요.'
            : '후보가 한 개 부족합니다. 남은 예산으로 더 요청하거나 직접 작성하세요.'}
      </blockquote>
      <h2>릴리스 노트 · {actions[state.decision!]}</h2>
      <p>
        {!result || !adopted || !result.lines.length
          ? '검토나 인계가 끝날 때까지 게시를 보류하세요.'
          : !result.valid.includes(result.lines[adopted.pick])
            ? '게시 보류 · 승인 목록에 맞는 문구를 선택해야 합니다.'
            : result.valid.length < 2
              ? '선택한 문구는 사실과 일치하지만 검토용 대안이 부족합니다.'
              : '선택한 문구가 승인 목록과 일치하고 검토용 대안도 확보했습니다.'}{' '}
        {limits[state.limit!]} 다시 검토하세요.
      </p>
    </>
  )
}
export default function ReleasePractice({
  state,
  update,
  screen,
  step,
  steps,
  reset,
  recordOnly,
}: Props & {
  screen?: 'first' | 'cause' | Release['stage']
  step: number
  steps: StepState
  reset: () => void
  recordOnly: boolean
}) {
  if (screen)
    return (
      <div className="mission">
        {screen === 'first' || screen === 'retry' ? (
          <Request state={state} update={update} />
        ) : screen === 'cause' || screen === 'pick' ? (
          <Pick state={state} update={update} />
        ) : screen === 'analysis' ? (
          <Analysis state={state} update={update} />
        ) : screen === 'transfer' ? (
          <Transfer update={update} />
        ) : (
          <Finish state={state} />
        )}
        {screen === 'finish' && <Record state={state} reset={reset} />}
      </div>
    )
  return (
    <>
      {!recordOnly && (
        <>
          {step === 0 && <p>개발자　/　릴리스 문구가 반복될 수 있는 이유를 메모장의 다음 단어 선택부터 추적합니다.</p>}
          {!state.first && (
            <p>
              <a href={url(routes.indexOf('sampling'))}>첫 기록이 없습니다. 릴리스 노트부터 시작하기 →</a>
            </p>
          )}
          <Sampling stage={step} steps={steps} />
        </>
      )}
      {state.first && <Record state={state} reset={reset} />}
    </>
  )
}
function Record({ state, reset }: { state: Release; reset: () => void }) {
  return (
    <details className="mission">
      <summary>릴리스 노트 기록 · {plans[state.first!.strategy]}</summary>
      <div className="mission-pair">
        <Result title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} attempt={state.first!} />
        {state.retry && <Result title="샘플링 재도전" attempt={state.retry} />}
      </div>
      {state.decision !== undefined && (
        <p>
          {actions[state.decision]} · {limits[state.limit!]} 다시 검토합니다.
        </p>
      )}
      <button onClick={reset}>샘플링 기록 지우고 다시 시작</button>
    </details>
  )
}
