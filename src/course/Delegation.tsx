import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { chapters } from './catalog'
import { Flow, Trace } from './Flow'
import Comparison from './Comparison'
import { durations, modes, type Mode } from './delegationModel'
import { Icon } from './Icon'
import './course.css'
import './delegation.css'

const chapter = chapters.find((c) => c.id === 'delegation')!
const sections = ['문제 발견', '가설 설정', '내부 원리', '구현 이해', '비교 실험', '실무 적용']
const routes = {
  chapter: '#course/chapter/delegation',
  reference: '#course/reference/context',
  experiment: '#course/experiment/delegation',
}
const storeKey = 'ai-lab.course.v1.delegation'
function initial() {
  const defaults = { step: 0, line: 0, mode: 'parallel' as Mode }
  try {
    const data = JSON.parse(sessionStorage.getItem(storeKey) ?? 'null')
    if (
      data &&
      [0, 1, 2, 3].includes(data.step) &&
      [0, 1, 2, 3, 4, 5].includes(data.line) &&
      modes.includes(data.mode)
    )
      return { step: Number(data.step), line: Number(data.line), mode: data.mode as Mode }
  } catch {
    /* Reading works with storage disabled. */
  }
  return defaults
}

function Reference() {
  return (
    <>
      <h1>컨텍스트는 어디에 남을까?</h1>
      <p>
        모델이 이번 응답을 만들 때 참고할 수 있는 입력을 컨텍스트라고 합니다. 지시문과 대화, 파일 내용, 도구가
        돌려준 결과가 여기에 들어갑니다. 한 번에 다룰 수 있는 범위가 컨텍스트 창입니다.
      </p>
      <h2>한 시점의 양과 누적 사용량</h2>
      <p>
        짧은 문서 1,000토큰을 두 번의 요청에 똑같이 넣는다고 해 볼게요. 두 번째 요청에도 문서는 1,000토큰만
        들어 있지만, 두 호출에 넣은 문서 분량을 합하면 2,000토큰입니다. 여기서는 다른 입력과 출력, 캐시 적용은
        생략했습니다.
      </p>
      <h2>조사를 나누면 무엇이 달라질까?</h2>
      <p>
        로그인 장애 예시에서는 네 조사자가 자기 공간에서 로그를 읽습니다. 메인에는 기본 입력 8,000토큰과 요약
        네 개가 남습니다.
      </p>
      <div className="dg-memory" aria-label="종합 직전 메인 점유량">
        {['직접 조사', '위임'].map((name, i) => (
          <div key={name}>
            {name} · {i ? '12,000' : '68,000'}토큰
            <div>
              <span />
              <span style={{ width: ((i ? 4 : 60) / 68) * 100 + '%' }} />
            </div>
          </div>
        ))}
      </div>
      <p>
        파란 구간은 두 방식에 공통인 8,000토큰입니다. 민트색 구간은 직접 읽은 원문 60,000토큰 또는 돌려받은
        요약 4,000토큰입니다. 각 조사자가 이미 처리한 원문은 전체 사용량에 포함됩니다.
      </p>
      <small>교육용 가정 · 실제 입력 길이는 지시문과 도구 결과, 보고서 분량에 따라 달라집니다.</small>
    </>
  )
}
export default function Delegation({ hash }: { hash: string }) {
  const [state, setState] = useState(initial)
  const [active, setActive] = useState(0)
  const [missing, setMissing] = useState(false)
  const previous = useRef('')
  const returnTo = useRef<{ y: number; target: HTMLElement | null } | null>(null)
  const reference = hash === routes.reference
  const experiment = hash === routes.experiment
  const reading = !reference && !experiment
  const change = (mode: Mode) => setState({ ...state, mode })
  useEffect(() => {
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(state))
    } catch {
      /* optional */
    }
  }, [state])
  useLayoutEffect(() => {
    document.title =
      (reference ? '컨텍스트 참고서' : experiment ? '위임 비교 실험' : chapter.question) + ' · AI Lab'
    if (reading && previous.current && returnTo.current) {
      const { y, target } = returnTo.current
      window.scrollTo(0, y)
      target?.focus({ preventScroll: true })
    } else {
      window.scrollTo(0, 0)
      document.getElementById('dg-main')?.focus({ preventScroll: true })
    }
    previous.current = hash
  }, [hash, reading, reference, experiment])
  useEffect(() => {
    if (!reading) return
    function update() {
      let index = 0
      sections.forEach((_, i) => {
        if ((document.getElementById('dg-' + i)?.getBoundingClientRect().top ?? Infinity) < 150) index = i
      })
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3) index = 5
      setActive(index)
    }
    update()
    window.addEventListener('scroll', update)
    return () => window.removeEventListener('scroll', update)
  }, [reading])
  function jump(i: number) {
    const el = document.getElementById('dg-' + i)
    el?.focus({ preventScroll: true })
    el?.scrollIntoView()
  }
  function savePosition(e: React.MouseEvent<HTMLAnchorElement>) {
    returnTo.current = { y: window.scrollY, target: e.currentTarget }
  }
  const back = <a href={routes.chapter}>23장으로 돌아가기</a>
  return (
    <div className="course dg">
      <header>
        <div className="co-wrap">
          <a className="co-logo" href="#course">
            <i />
            AI Lab
          </a>
          <nav aria-label="23장 학습 메뉴">
            {reading ? (
              <>
                <a href="#course/catalog">커리큘럼</a>
                <a href={routes.reference} onClick={savePosition}>
                  원리 참고서
                </a>
                <a href={routes.experiment} onClick={savePosition}>
                  실험실
                </a>
              </>
            ) : (
              back
            )}
          </nav>
        </div>
      </header>
      <main id="dg-main" tabIndex={-1} className="co-wrap">
        <div hidden={!reading}>
          <div className="dg-layout">
            <aside aria-label="이 장의 목차">
              <a href="#course/catalog">
                <Icon name="list" />
                6부 · 에이전트 엔지니어링
              </a>
              <strong>23장 · 서브 에이전트</strong>
              <div>
                {sections.map((s, i) => (
                  <button key={s} aria-current={i === active ? 'step' : undefined} onClick={() => jump(i)}>
                    <b>0{i + 1}</b>
                    {s}
                  </button>
                ))}
              </div>
            </aside>
            <div className="dg-copy">
              <h1>{chapter.question}</h1>
              <p className="dg-lead">
                긴 로그를 나눠 읽히면 내 대화는 짧아집니다. 그런데 전체 토큰은 더 쓸 수 있어요. 로그인 한 건을
                따라가며 어디서 차이가 생기는지 살펴봅시다.
              </p>
              <section>
                <h2 id="dg-0" tabIndex={-1}>
                  로그인이 가끔 실패합니다
                </h2>
                <small>가상 장애 사례 · 로그와 재현 결과는 교육용 예시입니다.</small>
                <p>
                  “인증이 만료됐습니다.” 첫 조사 보고서는 이 한 줄이 전부였습니다. 어느 요청에서 문제가
                  났는지조차 알 수 없었죠. 이번에는 실패한 요청 <code>r17</code>을 골라 다시 조사합니다.
                </p>
                <Flow step={state.step} setStep={(step) => setState({ ...state, step })} />
                <p>
                  확인할 곳은 인증 코드, DB 로그, 게이트웨이 설정, 최근 변경 내역입니다.{' '}
                  <strong>요청 ID와 원인 설정, 재현할 입력</strong>을 모두 찾으면 성공입니다.
                </p>
                <p>
                  그림은 한 메인 에이전트가 네 곳에 조사를 맡기고 보고서만 받는 과정입니다. 이렇게 일부 작업을
                  맡아 따로 수행하는 조사자를 <strong>서브 에이전트</strong>라고 부릅니다.
                </p>
              </section>
              <section>
                <h2 id="dg-1" tabIndex={-1}>
                  한 대화에서 읽을까, 나눠서 읽힐까?
                </h2>
                <p>
                  직접 읽으면 인증 로그의 시각과 설정을 오가며 바로 대조할 수 있습니다. 대신 긴 원문이 계속
                  대화에 남습니다. 다음 질문을 할 때 그 기록을 다시 읽어야 할 수도 있죠.
                </p>
                <p>
                  반면 네 자료를 서로 기다리지 않고 읽을 수 있다면 동시에 조사해 시간을 줄일 수 있습니다. 다만
                  같은 지시를 반복해서 보내고, 보고서를 합치는 일도 생깁니다.
                </p>
                <p>
                  먼저 예상해 보세요. 네 조사자를 한 명씩 순서대로 실행해도 시간과 대화 공간을 모두 아낄 수
                  있을까요?
                </p>
              </section>
              <section>
                <h2 id="dg-2" tabIndex={-1}>
                  네 개의 대화에서 하나의 보고서로
                </h2>
                <p>
                  모델이 지금 답할 때 참고하는 정보를 <strong>컨텍스트</strong>라고 합니다. Claude Code에서
                  서브 에이전트는 각자의 컨텍스트에서 요청을 처리하고 결과를 메인 대화에 반환합니다. 각자의
                  호출도 사용량에 들어갑니다.
                </p>
                <p>
                  조사자가 원문을 그대로 보낸다면 메인 대화도 다시 커집니다. 어디까지 줄여도 될까요? 아래는
                  같은 시간대의 서로 다른 요청 두 건입니다.
                </p>
                <div className="dg-logs">
                  <div className="dg-caption">
                    <strong>가상 로그</strong>
                    <button aria-pressed={missing} onClick={() => setMissing(!missing)}>
                      {missing ? '요청 ID 복원' : '요청 ID 빼기'}
                    </button>
                  </div>
                  <div aria-live="polite">
                    {[
                      'auth.log    인증 응답 3초',
                      'gateway     2초 후 연결 종료',
                      'auth.log    인증 만료',
                    ].map((s, i) => (
                      <div key={s}>
                        <code>{missing ? ' — ' : i === 2 ? 'r18' : 'r17'}</code>
                        <code>{s}</code>
                      </div>
                    ))}
                    <p>
                      {missing
                        ? '두 인증 기록 중 어느 것이 연결 종료와 관련 있는지 알 수 없습니다. 원문을 다시 확인해야 합니다.'
                        : '인증 만료는 r18에서 발생했습니다. r17의 게이트웨이는 인증 응답이 오기 전에 연결을 닫았습니다.'}
                    </p>
                  </div>
                </div>
                <p>
                  첫 보고서는 다른 요청의 오류를 가져왔습니다. 요약할 때 같은 사건을 확인할 열쇠인 요청 ID와
                  근거 위치를 남겨야 하는 이유입니다.
                </p>
                <a href={routes.reference} onClick={savePosition}>
                  원리 참고서 · 컨텍스트와 누적 토큰 <Icon name="arrow" />
                </a>
                <small>
                  제품 동작 ·{' '}
                  <a href="https://code.claude.com/docs/en/sub-agents" target="_blank" rel="noreferrer">
                    Claude Code 공식 문서
                  </a>{' '}
                  · 2026-12-31 확인
                </small>
              </section>
              <section>
                <h2 id="dg-3" tabIndex={-1}>
                  어떤 정보를 돌려달라고 할까?
                </h2>
                <p>
                  네 조사자가 같은 형식으로 결과를 보내면 대조하기 쉽습니다. 아래는 별도 공간을 만들고 세
                  필드만 반환하는 교육용 의사 코드입니다. 공개된 동작을 설명하기 위해 만든 예시이며, 실제 내부
                  함수나 호출 횟수를 보여 주지는 않습니다.
                </p>
                <Trace line={state.line} select={(line, step) => setState({ ...state, line, step })} />
                <button
                  className="dg-link"
                  onClick={() => {
                    const target = document.querySelector<HTMLButtonElement>(
                      '.dg-flow button[aria-pressed=true]',
                    )
                    target?.focus()
                    target?.scrollIntoView({ block: 'center' })
                  }}
                >
                  선택한 단계의 흐름 그림 보기 <Icon name="arrow" />
                </button>
                <p>
                  예를 들어 게이트웨이 담당은 <code>r17 / gateway.conf / 제한 2초</code>를 반환합니다. 인증
                  응답은 3초가 걸렸고, 최근 설정 변경은 제한 시간을 5초에서 2초로 줄였습니다.
                </p>
                <p>
                  <strong>재현 결과</strong> · 테스트 환경에서 인증 응답을 3초 지연시키면 제한이 2초일 때
                  실패하고 5초일 때 성공합니다. 같은 입력에서 제한만 바꿔 원인 가설을 확인했습니다.
                </p>
                <details>
                  <summary>같은 조사를 맡기는 요청 예시</summary>
                  <p>
                    로그인 요청 r17을 조사해 줘. 인증 코드, DB 로그, 게이트웨이 설정, 배포 변경 내역을 각각
                    읽기 전용으로 확인해. 각 보고서에는 요청 ID, 근거 파일과 위치, 관찰 사실을 남겨. 요청 당시
                    설정인지 확인하고, 대조할 근거가 빠졌다면 미확인으로 표시해 줘. 마지막에 원인 후보와 재현
                    방법을 정리해 줘.
                  </p>
                </details>
              </section>
              <section>
                <h2 id="dg-4" tabIndex={-1}>
                  무엇을 얼마나 아꼈을까?
                </h2>
                <p>
                  모델, 자료, 권한, 보고서 형식은 같습니다. 직접 조사와 네 곳에 위임한 결과를 비교합니다.
                  수치는 원리를 설명하기 위해 가정한 값입니다.
                </p>
                <Comparison mode={state.mode} change={change} />
                <p>
                  병렬 조사에서는 180초가 75초로 줄었습니다. 같은 네 조사를 순서대로 하면 다시 180초입니다.{' '}
                  <strong>조사를 나누면 원문을 격리할 수 있고, 동시에 실행해야 대기 시간이 겹칩니다.</strong>
                </p>
                <p>
                  버튼 색과 테스트 하나만 바꾸면 어떨까요? 직접 수정은 3,200토큰에 12초, 세 곳에 위임하면
                  15,800토큰에 28초입니다. 같은 테스트를 통과했으니 이때는 직접 수정하겠습니다.
                </p>
                <a href={routes.experiment} onClick={savePosition}>
                  실험실에서 시간 비교하기 <Icon name="arrow" />
                </a>
              </section>
              <section>
                <h2 id="dg-5" tabIndex={-1}>
                  API 100개라면 열 곳에 맡길까요?
                </h2>
                <p>
                  개수보다 먼저 변경 규칙을 확인하세요. 이름만 일괄 변경한다면 변환 스크립트를 작성하고 회귀
                  테스트를 돌려 봅니다. 각 서비스의 예외를 따로 해석해야 한다면 그 조사만 나눌 수 있습니다.
                </p>
                <p>
                  모든 서비스가 같은 타입을 고친다면 한 곳에서 변경 순서를 관리합니다. 열 보고서를 합치려고
                  원문을 다시 읽어야 한다면 늘어난 시간과 토큰도 함께 계산하세요.
                </p>
                <h3>다음 업무에서 확인할 세 가지</h3>
                <ul>
                  <li>다른 조사 결과를 기다리지 않고 시작할 수 있나요?</li>
                  <li>원문을 버려도 짧은 보고서만으로 결론을 검증할 수 있나요?</li>
                  <li>추가로 드는 토큰만큼 시간을 아끼거나 다음 작업에 필요한 공간을 확보하나요?</li>
                </ul>
                <p>
                  셋 다 그렇다면 위임을 시도할 만합니다. 판단이 어렵다면 한 영역만 먼저 맡겨 보고, 원문을 다시
                  찾은 횟수와 검증까지 걸린 시간을 비교하세요.
                </p>
              </section>
              <footer>
                <a href="#course/catalog">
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
            {reference ? (
              <Reference />
            ) : (
              <>
                <h1>병렬 실행은 얼마나 빠를까?</h1>
                <p>
                  직접 수행을 기준으로 위임 결과를 비교해 보세요. ‘장애 · 순차 조사’를 선택하면 작업량은
                  그대로 두고 네 조사자의 시작 시점만 달라집니다.
                </p>
                <Comparison mode={state.mode} change={change} />
                {state.mode !== 'button' && <Timeline parallel={state.mode === 'parallel'} />}
              </>
            )}
            <footer>{back}</footer>
          </div>
        )}
      </main>
    </div>
  )
}

function Timeline({ parallel }: { parallel: boolean }) {
  return (
    <>
      <h2>조사 시간이 겹치는 구간</h2>
      <p>분배 5초가 끝난 시점을 0초로 둡니다. 아래 막대는 조사 시간만 나타냅니다.</p>
      <div className="dg-timeline">
        {durations.map((n, i) => {
          const start = parallel ? 0 : durations.slice(0, i).reduce((a, b) => a + b, 0)
          return (
            <div key={n}>
              <span>{['인증', 'DB', '게이트웨이', '변경 내역'][i]}</span>
              <div>
                <i style={{ marginLeft: start / 1.5 + '%', width: n / 1.5 + '%' }} />
              </div>
              <span>
                {start}~{start + n}초
              </span>
            </div>
          )
        })}
      </div>
      <p>
        마지막 보고서가 도착하기까지 {parallel ? '45' : '150'}초가 걸립니다. 여기에 분배와 종합·검증 30초를
        더합니다.
      </p>
    </>
  )
}
