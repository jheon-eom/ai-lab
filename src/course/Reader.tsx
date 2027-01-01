import { Exchange } from './CaseDialogue'
import { BatchCase, RequestCost, RequestEvidence } from './RequestReview'
import { requestGuide as guide } from './lessons/part1'
import { Passage } from './Passage'
import { RequestTrace } from './RequestTrace'
import { brand } from './brand'
import { useEffect, useState } from 'react'
import { chapters } from './catalog'
import { calculations } from './calculations'
import { lessons } from './lessons'
import type { Lesson } from './lessons/types'
import { sources } from './lessons/sources'
import { Header } from './Header'
import { Icon } from './Icon'
import { Choices, Panel } from './Controls'
import { ChapterLinks } from './ChapterLinks'
import { useReadingPosition } from './readingPosition'
import { chapterSection, jump, sections, urls, routes } from './navigation'
import './course.css'
import './delegation.css'
import './reader.css'

function Situation({ lesson }: { lesson: Lesson }) {
  return (
    <>
      <p>{lesson.situation}</p>
      {lesson.scene?.map(({ speaker, text }) =>
        speaker ? (
          <div className="rd-message" data-speaker={speaker} key={text}>
            <div className="rd-speaker">{speaker}</div>
            <p>{text}</p>
          </div>
        ) : (
          <Passage key={text} text={text} />
        ),
      )}
    </>
  )
}

function TrialSummary({ lesson }: { lesson: Lesson }) {
  return (
    <table className="rd-methods rd-trials">
      <caption>한 번씩 실행한 가상 기록 · 처리량과 시간은 교육용 가정입니다.</caption>
      <thead>
        <tr><th scope="col">방법</th><th scope="col">결과와 근거</th><th scope="col">처리량과 시간</th></tr>
      </thead>
      <tbody>
        {lesson.trials.map(t => (
          <tr key={t.name}>
            <th scope="row">{t.name}</th>
            <td>{t.output}<span>{t.check}</span></td>
            <td>{format(t.tokens)}토큰<br />{format(t.seconds)}초</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function SplitBar({ share, first, second }: { share: number; first: string; second: string }) {
  return (
    <>
      <div className="rd-split" aria-hidden="true"><div style={{ width: share * 100 + '%' }} /></div>
      <div className="rd-ratio">
        <span>{first} {format(share * 100)}%</span>
        <span>{second} {format((1 - share) * 100)}%</span>
      </div>
    </>
  )
}

function RequestComparison({ lesson }: { lesson: Lesson }) {
  const example = lesson.comparison
  if (!example) return null
  const methods = lesson.trials.filter(t => t.calls !== undefined)
  const rows = [
    ['모델 호출', ...methods.map(t => t.calls + '회')],
    ['전체 토큰', ...methods.map(t => format(t.tokens))],
    ['소요 시간', ...methods.map(t => t.seconds + '초')],
    ['확인한 조건', ...methods.map(t => t.output.split(' · ')[0])],
  ]
  return (
    <>
      <Passage text={example.scenario} />
      <div className="rd-message" data-speaker="개발자">
        <div className="rd-speaker">개발자</div>
        <p>{example.prompt}<code className="rd-attachment">{example.code}</code></p>
      </div>
      <table className="rd-methods">
        <caption>같은 조건을 찾은 두 요청 · 교육용 가정</caption>
        <thead>
          <tr>
            <th scope="col">비교 항목</th>
            {methods.map(t => <th key={t.name} scope="col">{t.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {values.map((value, i) => <td key={methods[i].name}>{value}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <Passage text={example.takeaway} />
    </>
  )
}

function Walkthrough({
  lesson,
  step,
  select,
  code = false,
}: {
  lesson: Lesson
  step: number
  select: (i: number) => void
  code?: boolean
}) {
  const { steps } = lesson
  if (code)
    return (
      <Panel kind="trace">
        <div className="dg-caption">
          <strong>교육용 의사 코드</strong>줄을 선택해 값 확인하기
        </div>
        {steps.map((s, i) => (
          <button key={i} onClick={() => select(i)} aria-pressed={step === i}>
            <span>{i + 1}</span>
            <code>{s.code}{lesson.followup && <b className="rd-copy-value">{s.title} · {s.value}</b>}</code>
          </button>
        ))}
        <div aria-live="polite">
          <strong>{steps[step].value}</strong>
          <br />
          {steps[step].note}
        </div>
      </Panel>
    )
  return (
    <figure className="dg-flow rd-flow">
      <div className="rd-path">
        {steps.map((s, i) => (
          <button key={i} onClick={() => select(i)} aria-pressed={step === i}>
            <span>
              {i + 1} · {s.title}
            </span>
            <strong>{s.value}</strong>
            {i < steps.length - 1 && <Icon name="right" />}
          </button>
        ))}
      </div>
      <figcaption aria-live="polite">{steps[step].note}</figcaption>
      <div className="dg-flow-nav">
        <button disabled={!step} onClick={() => select(step - 1)}>
          <Icon name="right" />
          이전 단계
        </button>
        <span>
          {step + 1} / {steps.length}
        </span>
        <button disabled={step === steps.length - 1} onClick={() => select(step + 1)}>
          다음 단계
          <Icon name="right" />
        </button>
      </div>
    </figure>
  )
}

const counts = [1, 10, 100]
const format = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 2 })
function Lab({
  lesson,
  choice,
  count,
  change,
}: {
  lesson: Lesson
  choice: number
  count: number
  change: (i: number, n: number) => void
}) {
  const { trials } = lesson
  const base = lesson.paired ? choice - 1 : 0
  const a = trials[base],
    b = trials[choice]
  return (
    <Panel kind="lab">
      <div className="dg-caption">
        <strong>가상 실행 비교 · 교육용 가정</strong>
        <button onClick={() => change(lesson.comparison ? 2 : 1, 1)}>초기화</button>
      </div>
      <p>
        {trials.length > 2
          ? '기준은 ‘' + a.name + '’입니다. 비교할 방법을 고르세요.'
          : '두 방식의 결과를 먼저 보고 반복 횟수를 바꿔 보세요.'}
      </p>
      {trials.length > 2 && (
        <Choices
          label="비교할 방법"
          choices={trials
            .map((t, i) => [i, t.name] as const)
            .filter(([i]) => i > 0 && (!lesson.paired || i % 2 === 1))}
          value={choice}
          change={(i) => change(i, count)}
        />
      )}
      <div aria-live="polite">
        {[a, b].map((t) => (
          <div key={t.name} className="rd-output">
            <strong>{t.name}</strong>
            <p>{t.output}</p>
            <small>{t.check}</small>
          </div>
        ))}
      </div>
      {lesson.comparison && (
        <p aria-live="polite">
          {choice === 2
            ? '두 답변 모두 auth.ts 18행을 근거로 제시합니다. 이미 이 줄이 있다면 검색을 생략해도 됩니다.'
            : '질문만 하면 토큰은 적게 들지만 세션 만료를 뒷받침할 근거가 없습니다. 설정을 바꾸기 전에 코드를 확인하세요.'}
        </p>
      )}
      <div className="rd-count">
        <strong>같은 실험 반복</strong>
        <Choices
          label="반복 횟수"
          choices={counts.map((n) => [n, n + '회'] as const)}
          value={count}
          change={(n) => change(choice, n)}
        />
      </div>
      <div aria-live="polite">
        {(['tokens', 'seconds'] as const).map((k) => {
          const unit = k === 'tokens' ? '토큰' : '초'
          const delta = (b[k] - a[k]) * count
          return (
            <div key={k} className="dg-metric">
              <strong>
                {k === 'tokens' ? '전체 처리량' : '검증까지 걸린 시간'} ·{' '}
                {delta === 0 ? '동일' : format(Math.abs(delta)) + unit + (delta > 0 ? ' 증가' : ' 감소')}
              </strong>
              {[a, b].map((t, i) => (
                <div key={i}>
                  <span>{i ? '비교' : '기준'}</span>
                  <span className="dg-track" aria-hidden="true">
                    <i style={{ width: (100 * t[k]) / Math.max(1, a[k], b[k]) + '%' }} />
                  </span>
                  <span>
                    {format(t[k] * count)}
                    {unit}
                  </span>
                </div>
              ))}
            </div>
          )
        })}
      </div>
      <details>
        <summary>값을 어떻게 비교했나요?</summary>
        <p>
          각 방법을 한 번 실행할 때의 처리량과 경과 시간을 가정하고 반복 횟수를 곱했습니다. 각 지표에서 큰
          값을 기준으로 막대를 그립니다. 실험 사이의 병렬화와 캐시 공유는 제외했습니다. 별도 단가가 없는 한
          토큰 수를 청구액으로 환산할 수 없습니다. 예시 출력 하나로 반복 성공률을 판단하지 마세요.
        </p>
      </details>
    </Panel>
  )
}
function Citation({ lesson }: { lesson: Lesson }) {
  const links = [
    lesson.source,
    ...(lesson.source === 'mcp'
      ? ['search' as const]
      : lesson.source === 'loop'
        ? ['commands' as const]
        : lesson.source === 'cache'
          ? ['kv' as const]
          : []),
  ]
  return (
    <small className="rd-source">
      원리 참고 ·{' '}
      {links.map((key) => (
        <a key={key} href={sources[key][1]} target="_blank" rel="noreferrer">
          {sources[key][0]}
        </a>
      ))}{' '}
      · 2026-12-31 확인
    </small>
  )
}
function readState(id: string, lesson: Lesson) {
  try {
    const s = JSON.parse(sessionStorage.getItem(id) ?? 'null')
    if (
      s &&
      (!lesson.paired || s.choice % 2 === 1) &&
      Number.isInteger(s.step) &&
      lesson.steps[s.step] &&
      Number.isInteger(s.choice) &&
      s.choice > 0 &&
      lesson.trials[s.choice] &&
      counts.includes(s.count)
    )
      return { step: Number(s.step), choice: Number(s.choice), count: Number(s.count) }
  } catch {
    /* session storage may be disabled */
  }
  return { step: 0, choice: lesson.comparison ? 2 : 1, count: 1 }
}
export default function Reader({ id, hash }: { id: string; hash: string }) {
  const chapter = chapters.find((c) => c.id === id)!
  const lesson = lessons[id]
  const path = urls(id)
  const reference = hash === path.reference,
    experiment = hash === path.experiment
  const reading = !reference && !experiment
  const key = 'ai-lab.course.v1.lesson.' + id
  const [state, set] = useState(() => readState(key, lesson))
  const calc = calculations[id]
  const [amount, adjust] = useState(() => {
    try {
      const raw = sessionStorage.getItem(key + '.value')
      if (calc && raw !== null && Number(raw) >= calc.min && Number(raw) <= calc.max) return Number(raw)
    } catch {
      /* optional */
    }
    return calc?.initial ?? 0
  })
  const calculator = calc && (
    <div className="rd-calculator">
      <div className="dg-caption">
        <strong>조건을 바꿔 계산하기</strong>
        <button onClick={() => adjust(calc.initial)}>기본값 복원</button>
      </div>
      <label>
        {calc.label} · {amount.toLocaleString('ko-KR')}
        {calc.unit}
        <input
          type="range"
          min={calc.min}
          max={calc.max}
          step={calc.step}
          value={amount}
          onChange={(e) => adjust(Number(e.target.value))}
        />
      </label>
      {id === 'sampling' && <SplitBar share={1 / (1 + (2 / 3) ** (1 / amount))} first="인증" second="화면" />}
      {id === 'attention' && <SplitBar share={1 / (1 + Math.exp(-amount))} first="Draft" second="Order" />}
      {id === 'request' && <CallLedger length={amount} />}
      <p aria-live="polite">{calc.explain(amount)}</p>
      <small>이 계산은 아래의 고정된 비교 사례와 독립적입니다.</small>
    </div>
  )
  useEffect(() => {
    if (calc)
      try {
        sessionStorage.setItem(key + '.value', String(amount))
      } catch {
        /* optional */
      }
  }, [calc, key, amount])
  const { active, savePosition } = useReadingPosition(reading, chapterSection(hash), id)
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(state))
    } catch {
      /* optional */
    }
  }, [key, state])
  useEffect(() => {
    document.title =
      chapter.number +
      '장 · ' +
      (reference ? '원리 참고서' : experiment ? '비교 실험' : chapter.question) +
      ' · ' +
      brand
  }, [chapter, reference, experiment])
  const figure = { lesson, step: state.step, select: (step: number) => set({ ...state, step }) }
  const lab = (
    <Lab
      lesson={lesson}
      choice={state.choice}
      count={state.count}
      change={(choice, count) => set({ ...state, choice, count })}
    />
  )
  const back = <a href={path.chapter}>{chapter.number}장으로 돌아가기</a>
  return (
    <div className="course dg rd">
      <Header hash={hash} onLeave={reading ? savePosition : undefined} />
      <main className="co-wrap" id="dg-main" tabIndex={-1}>
        <div hidden={!reading}>
          <div className="dg-layout">
            <aside aria-label="이 장의 목차">
              <a href={routes.catalog}>
                <Icon name="list" />
                {chapter.part}부 · {chapter.title}
              </a>
              <strong>
                {chapter.number}장 · {chapter.principles.split(',')[0]}
              </strong>
              <div>
                {sections.map((s, i) => (
                  <button
                    key={s}
                    aria-current={active === i ? 'step' : undefined}
                    onClick={() => jump('dg-' + i)}
                  >
                    <b>0{i + 1}</b>
                    {s}
                  </button>
                ))}
              </div>
            </aside>
            <div className="dg-copy dg-reading">
              <h1>{chapter.question}</h1>
              <p className="dg-lead">{chapter.insight}</p>
              <section>
                <h2 tabIndex={-1} id="dg-0">
                  {lesson.caseTitle}
                </h2>
                <small>가상 업무 사례 · 입력과 실행 결과는 교육용 예시입니다.</small>
                <Situation lesson={lesson} />
                {!lesson.followup && <Walkthrough {...figure} />}
                {lesson.comparison && (
                  <>
                    <div className="rd-message" data-speaker="Claude">
                      <div className="rd-speaker">Claude</div>
                      <p>{lesson.comparison.result}</p>
                    </div>
                    <Passage text={lesson.comparison.question} />
                  </>
                )}
              </section>
              <section>
                <h2 tabIndex={-1} id="dg-1">
                  {lesson.followup?.question ?? lesson.prediction}
                </h2>
                {lesson.comparison ? (
                  <RequestComparison lesson={lesson} />
                ) : (
                  <>
                    <Passage text={lesson.prediction} />
                    {lesson.followup && (
                      <>
                        <Exchange {...lesson.followup} />
                        <Passage text={lesson.followup.bridge} />
                      </>
                    )}
                  </>
                )}
              </section>
              <section>
                <h2 tabIndex={-1} id="dg-2">
                  {lesson.concept}
                </h2>
                <Passage text={lesson.mechanism} />
                {lesson.details && <RequestTrace details={lesson.details} />}
                <Passage text={lesson.limit} />
                {lesson.followup && <Walkthrough {...figure} />}
                {id === 'request' && <Passage text={guide.ledger} />}
                {calculator}
                <a href={path.reference} onClick={savePosition}>
                  원리 참고서 · 단계별 값 살펴보기 <Icon name="arrow" />
                </a>
                <Citation lesson={lesson} />
              </section>
              <section>
                <h2 tabIndex={-1} id="dg-3">
                  {id === 'request' ? guide.codeTitle : lesson.steps[0].title + '부터 ' + lesson.steps.at(-1)!.title + '까지'}
                </h2>
                {id === 'request' ? <Passage text={guide.codeLead} /> :
                  <p>각 줄 아래에 실행 결과를 붙였습니다. 줄을 선택하면 그 값이 나온 이유를 확인할 수 있습니다.</p>}
                <Walkthrough {...figure} code />
                <button
                  className="dg-link"
                  onClick={() => {
                    const t = document.querySelector<HTMLButtonElement>(
                      '.dg-reading .rd-path button[aria-pressed=true]',
                    )
                    t?.focus()
                    t?.scrollIntoView({ block: 'center' })
                  }}
                >
                  그림에서 확인하기 <Icon name="arrow" />
                </button>
                {id === 'request' ? <RequestCost /> : <>
                <p>
                  <strong>마지막 값</strong> · {lesson.steps.at(-1)!.value}
                </p>
                <p>{lesson.steps.at(-1)!.note}</p>
                </>}
              </section>
              <section>
                <h2 tabIndex={-1} id="dg-4">
                  {id === 'request' ? guide.labTitle : lesson.followup?.lab}
                </h2>
                {id === 'request' && <Passage text={guide.labLead} />}
                {lesson.followup && (
                  <>
                    <TrialSummary lesson={lesson} />
                    <Passage text={lesson.decision} />
                    <h3>반복 횟수에 따른 처리량과 시간</h3>
                  </>
                )}
                {lab}
                {!lesson.followup && <Passage text={lesson.decision} />}
                {id === 'request' && <RequestEvidence />}
                <Passage
                  text={lesson.reversal}
                  prefix={<><strong>선택이 바뀌는 조건</strong> · </>}
                />
                <a href={path.experiment} onClick={savePosition}>
                  실험실에서 전체 결과 보기 <Icon name="arrow" />
                </a>
              </section>
              <section>
                <h2 tabIndex={-1} id="dg-5">
                  {lesson.nextCase}
                </h2>
                {lesson.followup && <Passage text={lesson.followup.example} />}
                <Passage text={lesson.application} />
                {id === 'request' && <BatchCase />}
                {id === 'workflow' && <Workflow />}
              </section>
              <ChapterLinks chapter={chapter} />
              <footer>
                <a href={routes.catalog}>
                  <Icon name="list" />
                  전체 커리큘럼
                </a>
                <button
                  onClick={() => {
                    document.getElementById('dg-main')?.focus()
                    window.scrollTo(0, 0)
                  }}
                >
                  처음으로
                </button>
              </footer>
            </div>
          </div>
        </div>
        {!reading && (
          <div className="dg-copy dg-extra">
            <div className="co-return">{back}</div>
            {reference ? (
              <>
                <h1>{lesson.concept}</h1>
                {lesson.followup && (
                  <>
                    <small>가상 대화 · 실행 결과와 수치는 교육용 예시입니다.</small>
                    <Situation lesson={lesson} />
                    <h2>{lesson.followup.question}</h2>
                    <Exchange {...lesson.followup} />
                    <Passage text={lesson.followup.bridge} />
                  </>
                )}
                <Passage text={lesson.mechanism} />
                {lesson.details && <RequestTrace details={lesson.details} />}
                {lesson.followup && <Passage text={lesson.limit} />}
                <Walkthrough {...figure} />
                {lesson.steps.map((s, i) => (
                  <div key={s.title} className="rd-reference">
                    <h2>
                      {i + 1}. {s.title}
                    </h2>
                    <code>{s.code}</code>
                    <p>
                      <strong>{s.value}</strong> · {s.note}
                    </p>
                  </div>
                ))}
                {id === 'request' && <RequestCost />}
                <h2>{lesson.followup ? '선택이 바뀌는 조건' : '적용할 때의 한계'}</h2>
                <Passage text={lesson.followup ? lesson.reversal : lesson.limit} />
                <Citation lesson={lesson} />
              </>
            ) : (
              <>
                <h1>{chapter.question}</h1>
                {lesson.followup && <small>가상 업무 사례 · 실제 도구를 호출하지 않습니다.</small>}
                <Situation lesson={lesson} />
                {lesson.followup && (
                  <>
                    <h2>{lesson.followup.question}</h2>
                    <Exchange {...lesson.followup} />
                  </>
                )}
                {lesson.comparison && <div className="rd-message" data-speaker="Claude">
                  <div className="rd-speaker">Claude</div>
                  <p>{lesson.comparison.result}</p>
                </div>}
                {id === 'request' && <Passage text={guide.ledger} />}
                {calculator}
                {id === 'request' && <Passage text={guide.labLead} />}
                {lesson.followup && <h2>{lesson.followup.lab}</h2>}
                {lab}
                <h2>전체 실행 기록 · 한 번 기준</h2>
                {lesson.trials.map((t) => (
                  <div className="rd-output" key={t.name}>
                    <strong>
                      {t.name} · {format(t.tokens)}토큰 · {format(t.seconds)}초
                    </strong>
                    <p>{t.output}</p>
                    <small>{t.check}</small>
                  </div>
                ))}
                <Passage text={lesson.decision} />
                {id === 'request' && <RequestEvidence />}
                <Passage text={lesson.reversal} />
              </>
            )}
            <footer>{back}</footer>
          </div>
        )}
      </main>
    </div>
  )
}

function CallLedger({ length }: { length: number }) {
  return (
    <div className="rd-ledger">
      <div>파란색은 입력, 보라색은 출력입니다. 막대 길이는 두 호출의 처리량을 비교합니다.</div>
      {[
        [600, 40],
        [640 + length, 80],
      ].map(([input, output], i) => (
        <div key={i}>
          <strong>
            {i + 1}차 · {i ? '검색 결과를 읽고 답변' : '검색 요청을 생성'}
          </strong>
          <div aria-hidden="true">
            <span style={{ width: (100 * input) / (720 + length) + '%' }} />
            <span style={{ width: (100 * output) / (720 + length) + '%' }} />
          </div>
          입력 {format(input)} + 출력 {output} = {format(input + output)}토큰
        </div>
      ))}
    </div>
  )
}

function Workflow() {
  const fields = [
    '업무와 성공 조건',
    '모델과 effort 전환 기준',
    '기억할 정보와 압축·초기화 조건',
    '공통 규칙과 스킬, 외부 도구 권한',
    '직접 수행과 위임, 자동화 중단 조건',
    '검사와 승인, 사람 인계',
    '품질·토큰·비용·시간·실패 기록과 채택 판단',
  ]
  const example = [
    '릴리스 점검 · 차단 이슈 ID와 테스트 결과가 모두 있어야 한다.',
    '기본 모델로 집계하고 근거 간 충돌이 남을 때만 추론 수준을 높여 재검토한다.',
    '테스트 명령만 장기 보존한다. 긴 로그는 ID와 경로를 남겨 압축하고 다음 릴리스는 새 대화로 시작한다.',
    '공통 권한은 읽기 전용. 점검 절차는 스킬, 이슈 조회는 읽기 전용 MCP로 제한한다.',
    '코드로 집계하고 독립 서비스 예외만 위임한다. CI를 세 번 확인해 변화가 없으면 중단한다.',
    '테스트 실패와 누락은 담당자에게 넘긴다. 실제 배포는 승인권자가 진행한다.',
    '차단 4건과 승인 경계를 유지하며 18,000 → 8,000토큰, 18 → 8점, 160 → 95초로 줄었다. 예외 검토안을 채택하고 한 건이라도 누락되면 원문 검토로 복귀한다.',
  ]
  const template = fields.map((s) => '## ' + s + '\n').join('\n')
  const [draft, write] = useState(template)
  return (
    <>
      <h2>내 프로젝트의 운영 문서</h2>
      {fields.map((field, i) => (
        <p key={field}>
          <strong>{field}</strong>
          <br />
          {example[i]}
        </p>
      ))}
      <label htmlFor="workflow">내 업무에 맞게 작성하기</label>
      <small>작성 내용은 이 화면에만 남습니다. 다른 장으로 이동하거나 새로고침하기 전에 저장하세요.</small>
      <textarea id="workflow" rows={14} value={draft} onChange={(e) => write(e.target.value)} />
      <a
        className="co-resume"
        href={'data:text/markdown;charset=utf-8,' + encodeURIComponent(draft)}
        download="ai-workflow.md"
      >
        운영 문서 저장 (.md) <Icon name="arrow" />
      </a>
    </>
  )
}
