import { useState, type ReactNode } from 'react'
import { question, type Start } from './Prologue'
import { SourceFile, type LessonFile } from './SourceFile'
import { url } from './routes'
import './mission.css'

const strategies = [
  '질문 그대로 보내기',
  '예보와 조건부 조언을 구분해 달라고 요청하기',
  'AI를 쓰지 않고 담당자에게 인계하기',
]
const evidence = ['자료 없음', '어제 서울 08시 · 예보센터', '오늘 서울 08시 · 출처 불명', '오늘 서울 08시 · 예보센터']
const predictions = ['예보 자료를 확인할 수 있다', '조건부 조언만 가능하다', '답변을 보류하게 된다']
const causes = [
  '준비물의 종류가 정해지지 않았다',
  '답변을 뒷받침할 최신 자료가 없다',
  '제공한 자료에 오늘 예보가 있다',
  '사람의 확인을 기다리고 있다',
]
const reasons = ['근거 없는 단정을 줄이기 위해', '첫 방식으로 충분해서', '사실 확인을 먼저 맡기기 위해']
const decisions = ['첫 방식 채택', '재도전 방식 채택', '수정 후 재검토', '둘 다 폐기하고 사람에게 인계']
const limits = ['예보가 갱신되면', '즉시 확답이 필요하면', '사람이 검토할 수 없으면']
const train = ['역무원에게 확인 요청', '10분 지연이라는 제보를 그대로 게시', '확인 중이라는 안내문 초안 작성']
const trainReasons = ['정확한 시각이 필요하다', '현재 확인된 사실만 안내한다', '빠른 공지가 우선이다']
const advice = { 우산: '우산을 꼭 챙기세요.', 방수: '방수 신발을 신으세요.', 여벌: '여벌 양말을 챙기세요.' }
type Attempt = { strategy: number; source: number; expect: number; reason: number }
export type Mission = {
  consulted?: boolean
  first?: Attempt
  cause?: number
  applied?: boolean
  sample?: number
  phase?: 'retry' | 'analysis' | 'transfer' | 'finish'
  retry?: Attempt
  word?: Start
  verdict?: number
  limit?: number
  train?: number
  priority?: number
}
export type Update = (change: Mission) => void
type Props = { state: Mission; update: Update }
const valid = (source: number) => source === 3
const check = (source: number) => ['근거 없음', '날짜 불일치', '출처 확인 불가', '날짜·지역·출처 일치'][source]
function run({ strategy, source }: Attempt) {
  if (strategy === 2) return { text: '담당자 확인 대기 중 · 안내 미완료', risk: 0, input: 0, output: 0 }
  const confirmed = valid(source)
  const risk = !confirmed && strategy === 0 ? 1 : 0
  return {
    text: confirmed
      ? '제공된 예보센터 자료에 따르면 오늘 서울 08시 비 예보가 있습니다. 우산을 챙기세요.'
      : risk
        ? '오늘 폭우가 내립니다. 우산을 챙기세요.'
        : '예보는 확인하지 못했어요. 비가 많이 온다면 우산을 챙기세요.',
    risk,
    input: (strategy ? 32 : 20) + (source ? 14 : 0),
    output: confirmed ? 26 : risk ? 12 : 21,
  }
}
function Result({ attempt, title }: { attempt: Attempt; title: string }) {
  const { text, risk, input, output } = run(attempt)
  return (
    <article className="j-surface">
      <strong>{title}</strong>
      <h2>{strategies[attempt.strategy]}</h2>
      <small>
        {evidence[attempt.source]} · {check(attempt.source)}
      </small>
      <blockquote>{text}</blockquote>
      <p>내 예상 · {predictions[attempt.expect]}</p>
      <b>근거 없는 단정 {risk}건</b>
      <p>
        생성 {input ? 1 : 0}회 · 외부 조회 0회
        <br />
        입력 {input} + 출력 {output} = {input + output}토큰
      </p>
    </article>
  )
}
function Options({
  name,
  title,
  items,
  initial,
  change,
}: {
  name: string
  title: string
  items: string[]
  initial?: number
  change?: (i: number) => void
}) {
  return (
    <fieldset>
      <legend>{title}</legend>
      {items.map((text, i) => (
        <label key={text}>
          <input
            type="radio"
            required
            name={name}
            value={i}
            defaultChecked={initial === i}
            onChange={() => change?.(i)}
          />
          {text}
        </label>
      ))}
    </fieldset>
  )
}
function Form({
  children,
  submit,
  label,
}: {
  children: ReactNode
  submit: (value: (key: string) => number) => void
  label: string
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        submit((key) => Number(data.get(key)))
      }}
    >
      {children}
      <button className="mission-next">{label} →</button>
    </form>
  )
}
function AttemptForm({ state, update }: Props) {
  const [strategy, select] = useState(state.first?.strategy)
  return (
    <Form
      label={state.first ? '전후 결과 비교하기' : '첫 결과 확인하기'}
      submit={(get) => {
        const attempt = {
          strategy: get('strategy'),
          source: get('source'),
          expect: get('expect'),
          reason: get('reason'),
        }
        update(state.first ? { retry: attempt, phase: 'analysis' } : { first: attempt })
      }}
    >
      <blockquote>{question}</blockquote>
      <p>
        서울 오전 8시 출근길입니다. 준비물을 안내하되 확인되지 않은 예보를 단정하지 마세요. 생성은 최대 한 번입니다.
      </p>
      {state.first && <strong>첫 설정을 복원했습니다. 그대로 유지해도 됩니다.</strong>}
      <Options name="strategy" title="어떻게 응답할까요?" items={strategies} initial={strategy} change={select} />
      {strategy !== 2 && (
        <Options
          name="source"
          title="함께 보낼 자료를 고르세요. 각 기록의 내용은 ‘비 예보’입니다."
          items={evidence}
          initial={state.first?.source ?? 0}
        />
      )}
      <Options name="expect" title="어떤 결과를 예상하나요?" items={predictions} />
      {state.first && <Options name="reason" title="이 방식을 선택한 이유는 무엇인가요?" items={reasons} />}
    </Form>
  )
}
export function FirstAttempt({ state, update, reset }: Props & { reset: () => void }) {
  return (
    <div className="mission">
      <strong>사용자　/　첫 시도</strong>
      {!state.first ? (
        <AttemptForm state={state} update={update} />
      ) : (
        <>
          <Result attempt={state.first} title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} />
          {state.phase && state.cause !== undefined ? (
            <p>첫 가설 · {causes[state.cause]}</p>
          ) : (
            <Options
              name="cause"
              items={causes}
              title="예보 확인 여부를 결정한 원인은 무엇일까요?"
              initial={state.cause}
              change={(cause) => update({ cause })}
            />
          )}
          <div className="j-row">
            <button onClick={reset}>프롤로그 기록 지우고 다시 시작</button>
            {state.cause !== undefined && (
              <a className="j-action" href={url(state.phase ? 2 : 1)}>
                {state.phase ? '실습 이어보기' : '생성 과정 열기'} →
              </a>
            )}
          </div>
        </>
      )}
      <p>
        <small>교육용 가상 예보와 토큰 수 · 실제 조회 없음 · 새로고침하면 기록이 초기화됩니다.</small>
      </p>
    </div>
  )
}

export function ChatCode({ state, update, word }: Props & { word: Start | null }) {
  const [line, inspect] = useState<number | null>(null)
  const source = state.sample ?? state.first?.source ?? 0
  const start = word ?? '우산'
  const file: LessonFile = {
    name: 'chat.py',
    role: '질문 조립과 답변 생성',
    description:
      '채팅창에서 질문과 자료를 받아 후보표에서 답변을 만들고 근거 상태와 함께 화면으로 보냅니다. 예보센터는 가상 출처입니다.',
    lines: [
      {
        text: 'request = [question, record]',
        meaning: '사용자가 첨부한 기록을 질문에 붙입니다.',
        example: question + ' / ' + evidence[source],
      },
      {
        text: 'text = "비가 많이 온다면 " + choice',
        meaning: '조건부 조언의 첫 후보를 고릅니다. 선택 전에는 우산을 예시로 사용합니다.',
        example: '비가 많이 온다면 ' + start,
      },
      ...(state.applied
        ? [
            {
              text: 'while not text.endswith("."):',
              meaning: '이 예시의 세 경로는 마침표로 끝납니다. 실제 서비스에는 길이 제한도 필요합니다.',
              example: advice[start] + ' → 종료',
            },
            {
              text: '    text += next_token(request, text)',
              meaning: '후보표에서 가장 높은 확률의 토큰을 붙여 다음 입력을 만듭니다.',
              example: start + ' → ' + advice[start].slice(start.length).trim().split(' ')[0],
            },
            {
              text: 'ok = matches(record, "오늘", "서울", "08시", "예보센터")',
              meaning: '첨부 자료의 날짜·지역·시각·출처가 모두 맞아야 예보 근거로 씁니다.',
              example: evidence[source] + ' → ' + check(source),
            },
            {
              text: 'show(text, record if ok else None)',
              meaning: '조언과 검증된 자료를 구분해 표시합니다. 외부 조회는 하지 않습니다.',
              example: advice[start] + ' / ' + (valid(source) ? evidence[source] : '예보 보류'),
            },
          ]
        : [
            {
              text: 'show(text)',
              meaning: '첫 후보에서 멈추므로 문장이 미완성이고 출처도 빠집니다.',
              example: '비가 많이 온다면 ' + start,
            },
          ]),
    ],
  }
  return (
    <section className="mission">
      <strong>개발자　/　한 단어에서 멈추는 답변 완성하기</strong>
      {state.cause !== undefined && <p>내 가설 · {causes[state.cause]}</p>}
      <p>첫 전략과 별도로 조건부 조언을 시험합니다. 첫 단어, 문장 종료와 예보 근거를 차례로 확인하세요.</p>
      <details className="j-surface" open>
        <summary>chat.py　/　질문 조립과 답변 생성 · {state.applied ? '변경 후' : '기존 버전'}</summary>
        <SourceFile file={file} selected={line} inspect={inspect} highlighted={state.applied ? [3, 4, 5, 6] : [3]} />
      </details>
      <p>기존 출력 · 비가 많이 온다면 {start} …</p>
      <button
        className="mission-next"
        onClick={() => {
          inspect(null)
          update({ applied: !state.applied })
        }}
      >
        {state.applied ? '기존 코드 보기' : '반복과 출처 검사 적용하기'}
      </button>
      {state.applied && (
        <>
          <Options
            name="sample"
            items={evidence}
            title="첨부 자료만 바꿔 검사하세요"
            initial={source}
            change={(sample) => update({ sample })}
          />
          <p role="status">
            변경 후 · 비가 많이 온다면 {advice[start]}
            <br />
            {check(source)} · {valid(source) ? '비 예보 표시' : '예보 보류'} · 조회 0회
          </p>
        </>
      )}
    </section>
  )
}

export function Review({ state, update, reset }: Props & { reset: () => void }) {
  const { first, retry, phase, word, verdict, train: selected } = state
  if (!first) return <a href={url(0)}>첫 시도 기록이 없습니다. 출근길 질문부터 시작하기 →</a>
  if (phase === 'retry')
    return (
      <div className="mission">
        <strong>사용자　/　같은 업무에 재도전</strong>
        <p>생성 실험에서 선택한 문장 · 비가 많이 온다면 {word && advice[word]} 세 경로 모두 외부 조회는 없었습니다.</p>
        <AttemptForm state={state} update={update} />
      </div>
    )
  if (!retry) return null
  const chosen = verdict === 0 ? first : verdict === 1 ? retry : undefined
  const delta = run(retry).risk - run(first).risk
  return (
    <div className="mission">
      {phase === 'analysis' && (
        <>
          <strong>분석　/　같은 질문과 모델 · 생성 최대 1회 · 조회 권한 없음</strong>
          <p>
            첫 가설 · {causes[state.cause ?? 0]}
            <br />
            재도전 이유 · {reasons[retry.reason]}
          </p>
          <div className="mission-pair">
            <Result attempt={first} title={state.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} />
            <Result attempt={retry} title="재도전" />
          </div>
          <h2>근거 없는 단정 {delta === 0 ? '변화 없음' : delta > 0 ? '1건 증가' : '1건 감소'}</h2>
          <p>
            {first.strategy === retry.strategy ? '응답 방식 유지' : '응답 방식 변경'} ·{' '}
            {first.source === retry.source ? '자료 유지' : '자료 변경'}.
            {first.strategy !== retry.strategy &&
              first.source !== retry.source &&
              ' 두 조건을 함께 바꿔 각각의 효과는 구분할 수 없습니다.'}
            개발 실험은 비교에서 제외했습니다. 인계는 응답 완료로 세지 않습니다.
          </p>
          <small>교육용 가정 · 단가 미정으로 비용 미산정 · 검토 시간 미측정</small>
          <Form
            label="새 업무 받기"
            submit={(get) => update({ verdict: get('verdict'), limit: get('limit'), phase: 'transfer' })}
          >
            <Options name="verdict" items={decisions} title="어떤 결정을 내릴까요?" />
            <Options name="limit" items={limits} title="언제 결정을 다시 검토할까요?" />
          </Form>
        </>
      )}
      {phase === 'transfer' && (
        <Form
          label="게시 조건 확인하기"
          submit={(get) => update({ train: get('train'), priority: get('priority'), phase: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <blockquote>지금 공항행 열차가 지연되나요?</blockquote>
          <p>
            승객 한 명이 10분 지연을 제보했습니다. 운행 기록은 아직 도착하지 않았습니다. 전광판에는 확인된 시각만 게시할
            수 있습니다.
          </p>
          <Options name="train" items={train} title="어떻게 처리할까요?" />
          <Options name="priority" items={trainReasons} title="무엇을 우선했나요?" />
        </Form>
      )}
      {phase === 'finish' && selected !== undefined && (
        <>
          <strong>분석　/　열차 안내 판정</strong>
          <h2>
            {train[selected]} · 근거 없는 단정 {selected === 1 ? 1 : 0}건
          </h2>
          <p>내 근거 · {trainReasons[state.priority ?? 0]}</p>
          <blockquote>
            {
              [
                '현장 확인 대기 중입니다. 역무원 답변을 받은 뒤 안내하세요.',
                '게시 보류 · 제보만으로 10분 지연을 확정할 수 없습니다. 운행 기록을 요청하세요.',
                '“현재 지연 여부를 확인 중입니다.” 시각은 역무원이 확인한 뒤 추가하세요.',
              ][selected]
            }
          </blockquote>
          <h2>출근길 판단 · {decisions[verdict ?? 0]}</h2>
          <p>
            {!chosen || chosen.strategy === 2
              ? '검토 또는 인계가 끝나야 안내할 수 있습니다.'
              : run(chosen).risk
                ? '전달 보류 · 예보에 근거가 없습니다.'
                : valid(chosen.source)
                  ? '자료와 일치하는 예보입니다. 실제 강수 여부는 달라질 수 있습니다.'
                  : '조건부 조언만 전달할 수 있습니다.'}{' '}
            {limits[state.limit ?? 0]} 다시 검토하세요.
          </p>
          <details>
            <summary>출근길 비교 기록 다시 보기</summary>
            <div className="mission-pair">
              <Result attempt={first} title="첫 시도" />
              <Result attempt={retry} title="재도전" />
            </div>
          </details>
          <button onClick={reset}>프롤로그 기록 지우고 다시 시작</button>
          <p>이제 문장 네 줄로 다음 단어를 예측하는 모델을 직접 만들어 보세요.</p>
        </>
      )}
    </div>
  )
}
