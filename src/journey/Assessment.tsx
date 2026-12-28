import { Form, Options } from './PracticeForm'
import { models, recent, score, today } from './evaluationData'
import { generate } from './releaseData'
import type { Release } from './ReleasePractice'

const choices = [...models, '추천을 끄고 직접 입력']
const predictions = ['네 건 중 3건 이상 일치', '네 건 중 2건 이하 일치', '추천하지 않아 채점할 수 없음']
const causes = [
  '시간을 함께 보면 더 정확할 것 같다',
  '기록을 많이 모은 쪽이 유리할 것 같다',
  '새 메모는 학습 메모와 다를 수 있다',
  '지금은 자동 추천을 신뢰하기 어렵다',
]
const reasons = [
  '별도 검증에서 정답을 더 자주 맞혔다',
  '검증 PPL이 더 낮았다',
  '기존 선택을 유지하고 더 확인한다',
  '검증 범위가 좁아 자동 추천을 보류한다',
]
const decisions = [
  '첫 선택을 제한적으로 채택',
  '재도전 선택을 제한적으로 채택',
  '다른 고객의 메모로 추가 검증',
  '자동 추천을 끄고 직접 입력',
]
const limits = [
  '다른 시간대에서 순위가 바뀌면',
  '검증 데이터가 학습에 섞였다면',
  '잘못된 추천을 수정하는 비용이 커지면',
]
const tests = ['A의 이름을 채택한다', 'B의 이름을 채택한다', '두 제안을 보류하고 개발자에게 확인한다']
const grounds = ['메모 검증 PPL이 더 낮다', '테스트에서 확인한 동작과 일치한다', '이름만으로는 검증 범위를 알기 어렵다']
type Attempt = { model: number; prediction: number }
export type AssessmentState = {
  first?: Attempt
  consulted?: boolean
  cause?: number
  stage?: 'retry' | 'analysis' | 'transfer' | 'finish'
  retry?: Attempt
  reason?: number
  decision?: number
  limit?: number
  test?: number
  ground?: number
}
type Props = { state: AssessmentState; update: (patch: AssessmentState) => void; release: Release }
function Request({ state, update }: Omit<Props, 'release'>) {
  return (
    <Form
      label={state.first ? '같은 검증 메모로 비교하기' : '첫 추천 확인하기'}
      submit={(get) => {
        const attempt = { model: get('model'), prediction: get('prediction') }
        update(state.first ? { retry: attempt, reason: get('reason'), stage: 'analysis' } : { first: attempt })
      }}
    >
      <strong>사용자　/　{state.first ? '같은 메모에 재도전' : '첫 선택'}</strong>
      <h2>내 메모장에 어떤 자동 완성을 쓸까요?</h2>
      <blockquote>오늘 나는 ___</blockquote>
      <p>
        새 메모 네 건에서 고객이 실제로 쓴 다음 단어를 1위로 세 번 이상 추천하는 것이 목표입니다. Bigram은 ‘나는’,
        Trigram은 ‘오늘 나는’을 봅니다. 추천을 끄고 직접 입력할 수도 있습니다.
      </p>
      {state.first && (
        <p>첫 선택을 복원했습니다. 입력과 평가할 위치는 같습니다. 이번에는 검증 결과를 알고 선택합니다.</p>
      )}
      <Options name="model" title="사용할 방식을 고르세요" items={choices} initial={state.first?.model} />
      <Options name="prediction" title="1위 추천은 얼마나 맞을까요?" items={predictions} />
      {state.first && <Options name="reason" title="결정에 영향을 준 근거는 무엇인가요?" items={reasons} />}
      <p>
        <small>교육용 가상 메모 · 학습과 분리한 네 건을 사용합니다. 새로고침하면 선택 기록이 사라집니다.</small>
      </p>
    </Form>
  )
}
function Result({ title, attempt }: { title: string; attempt: Attempt }) {
  const { model, prediction } = attempt
  const result = model < 2 ? score(recent, model) : null
  return (
    <article className="j-surface">
      <strong>{title}</strong>
      <h2>{choices[model]}</h2>
      <small>내 예상 · {predictions[prediction]}</small>
      {result ? (
        <>
          <blockquote>오늘 나는 {result.top}</blockquote>
          <b>
            1위 일치 {result.hits}/4 · 목표 {result.hits >= 3 ? '충족' : '미달'}
          </b>
          <p>
            학습 PPL {score(today, model).ppl.toFixed(2)} → 검증 PPL {result.ppl.toFixed(2)}
            <br />
            검증 평균 손실 {result.mean.toFixed(3)}비트
          </p>
          <details>
            <summary>메모별 채점 보기</summary>
            {result.items.map(({ target, loss }, i) => (
              <p key={i}>
                {i + 1}번 · 정답 {target} · {target === result.top ? '일치' : '불일치'} · {loss.toFixed(3)}비트
              </p>
            ))}
          </details>
        </>
      ) : (
        <p>직접 입력 · 추천이 없어 일치율과 PPL을 계산하지 않습니다. 입력 시간은 측정하지 않았습니다.</p>
      )}
    </article>
  )
}
function ReleaseCheck({ release }: { release: Release }) {
  const selected = release.decision === 0 ? release.first : release.decision === 1 ? release.retry : undefined
  const attempt = selected ?? release.retry ?? release.first
  const run = attempt && generate(attempt.strategy)
  const line = attempt && run?.lines[attempt.pick]
  return (
    <section className="j-surface">
      <strong>03장　/　샘플링에서 고른 문구 다시 보기</strong>
      <h2>검증 PPL로 게시 여부를 정할 수 있을까요?</h2>
      {run ? (
        <>
          <small>
            {selected ? '채택한 전략' : release.retry ? '재도전 기록 · 채택 보류' : '첫 시도 기록'} · 입력 {run.input} +
            출력 {run.output}토큰 · 유효 초안 {run.valid.length}개
          </small>
          <blockquote>{line ?? '게시할 문구를 선택하지 않았습니다.'}</blockquote>
          <p>
            {!line
              ? '선택이 없어 게시 보류입니다.'
              : run.valid.includes(line)
                ? '승인 목록의 날짜 필터와 일치합니다.'
                : '음성 입력은 승인되지 않았습니다. 게시를 보류하세요.'}
          </p>
        </>
      ) : (
        <>
          <small>기준 예시 · 이전 실습 기록 없음</small>
          <blockquote>메모 검색에 음성 입력을 추가했습니다.</blockquote>
          <p>이번 배포에는 날짜 필터만 승인됐습니다. 음성 입력 공지는 보류합니다.</p>
        </>
      )}
      <p>
        메모의 다음 단어를 잘 맞혀도 릴리스 문구의 사실성은 알 수 없습니다. 배포 승인 목록으로 따로 확인해야 합니다.
      </p>
    </section>
  )
}
export function AssessmentRecord({ state, reset }: { state: AssessmentState; reset: () => void }) {
  if (!state.first) return null
  return (
    <details className="mission">
      <summary>모델 평가 기록 · 첫 선택 {choices[state.first.model]}</summary>
      <p>
        내 예상 · {predictions[state.first.prediction]}
        <br />내 가설 · {causes[state.cause!]}
      </p>
      {state.retry && (
        <div className="mission-pair">
          <Result title="첫 선택" attempt={state.first} />
          <Result title="재도전" attempt={state.retry} />
        </div>
      )}
      <button onClick={reset}>모델 평가 기록 지우고 다시 시작</button>
    </details>
  )
}
export function Assessment({ state, update, release }: Props) {
  const { first, retry, stage, test, ground } = state
  if (!first || stage === 'retry')
    return (
      <div className="mission">
        <Request state={state} update={update} />
      </div>
    )
  if (!retry)
    return (
      <div className="mission">
        <strong>
          첫 선택　/　{choices[first.model]}
          {state.consulted ? ' · 이론 참고' : ''}
        </strong>
        <blockquote>오늘 나는 {first.model === 2 ? '___ (직접 입력)' : score(recent, first.model).top}</blockquote>
        <p>내 예상 · {predictions[first.prediction]}. 실제 정답은 학습 자료와 분리한 뒤 확인합니다.</p>
        <Form label="평가 코드로 확인하기" submit={(get) => update({ cause: get('cause') })}>
          <Options name="cause" title="이 결과를 예상한 이유는 무엇인가요?" items={causes} />
        </Form>
      </div>
    )
  const delta =
    first.model === 2 || retry.model === 2 ? null : score(recent, retry.model).hits - score(recent, first.model).hits
  const adopted = [first, retry][state.decision ?? -1]
  return (
    <div className="mission">
      {stage === 'analysis' && (
        <>
          <strong>분석　/　같은 검증 메모 네 건 · 세 번째 단어</strong>
          <h2>
            1위 일치 건수 ·{' '}
            {delta === null ? '직접 입력은 비교 제외' : delta > 0 ? '개선' : delta < 0 ? '악화' : '유지'}
          </h2>
          <p>
            첫 가설 · {causes[state.cause!]}
            <br />
            재도전 근거 · {reasons[state.reason!]}
          </p>
          <div className="mission-pair">
            <Result title={state.consulted ? '첫 선택 · 이론 참고' : '첫 선택'} attempt={first} />
            <Result title="재도전" attempt={retry} />
          </div>
          <p>
            입력과 채점 위치를 고정했습니다. 선택을 바꾸면 점수 차이는 모델의 차이입니다. 검증 정답을 본 뒤 다시
            선택했으므로 새 사례에서도 같은 순위일지는 알 수 없습니다.
          </p>
          <small>
            평가용 표 조회 · 각 모델은 정답 네 위치를 채점합니다. 추가 생성 호출은 없으며 비용과 검토 시간은
            미산정입니다.
          </small>
          <ReleaseCheck release={release} />
          <Form
            label="새 업무 받기"
            submit={(get) => update({ decision: get('decision'), limit: get('limit'), stage: 'transfer' })}
          >
            <Options name="decision" items={decisions} title="메모장에서는 어떻게 할까요?" />
            <Options name="limit" items={limits} title="언제 다시 검토할까요?" />
          </Form>
        </>
      )}
      {stage === 'transfer' && (
        <Form
          label="이름과 동작 대조하기"
          submit={(get) => update({ test: get('test'), ground: get('ground'), stage: 'finish' })}
        >
          <strong>사용자　/　새 업무</strong>
          <h2>회귀 테스트 이름을 고르세요</h2>
          <p>중복 태그를 저장한 뒤 목록을 읽으면 같은 태그가 한 개만 남습니다. 이 동작을 설명하는 이름이 필요합니다.</p>
          <blockquote>
            A　keepsDuplicateTags
            <br />
            B　removesDuplicateTags
          </blockquote>
          <p>
            가상의 두 도구가 각각 한 개씩 제안했습니다. 별도 메모 평가에서 A의 PPL은 1.6, B는 2.3입니다. 이름 하나를
            출력 한 토큰으로 가정합니다.
          </p>
          <Options name="test" items={tests} title="어떻게 처리할까요?" />
          <Options name="ground" items={grounds} title="판단 근거는 무엇인가요?" />
        </Form>
      )}
      {stage === 'finish' && test !== undefined && (
        <>
          <strong>분석　/　테스트 이름 판정</strong>
          <h2>{tests[test]}</h2>
          <p>선택 근거 · {grounds[ground!]}</p>
          <blockquote>
            {
              [
                '수정 필요 · A는 중복 태그를 유지한다는 뜻이라 실제 결과와 어긋납니다.',
                '동작 일치 · B는 중복 태그가 제거되는 결과를 설명합니다.',
                '검토 대기 · 담당자에게 같은 태그가 한 개만 남는다는 검증 조건을 전달하세요.',
              ][test]
            }
          </blockquote>
          <p>
            출력 2토큰 중 동작에 맞는 후보는 1개입니다. {ground === 0 ? '선택 근거를 다시 보세요. ' : ''}메모 PPL은
            테스트 이름과 코드의 일치를 측정하지 않습니다.
          </p>
          <h2>메모장 · {decisions[state.decision!]}</h2>
          <p>
            {!adopted || adopted.model === 2
              ? '추가 근거가 생기기 전까지 자동 추천 적용을 보류합니다.'
              : score(recent, adopted.model).hits >= 3
                ? '이번 네 건에서는 목표를 충족했습니다. 미사용 테스트 메모로 다시 확인하세요.'
                : '이번 네 건에서 목표에 미달했습니다. 적용 전에 추가 검증하세요.'}{' '}
            {limits[state.limit!]} 다시 판단하세요.
          </p>
        </>
      )}
    </div>
  )
}
