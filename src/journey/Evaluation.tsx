import { Assessment, AssessmentRecord, type AssessmentState } from './Assessment'
import type { Release } from './ReleasePractice'
import { routes, url } from './routes'
import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { files, models, recent, score, today } from './evaluationData'
import './evaluation.css'

function Split() {
  const [mix, setMix] = useState(false)
  const pool = mix ? [...today, ...recent] : today
  const apples = pool.filter((text) => text.includes('사과를')).length
  return (
    <>
      <h2>검증할 답을 학습에 미리 넣으면 어떻게 될까요?</h2>
      <div className="j-choices">
        <button aria-pressed={!mix} onClick={() => setMix(false)}>
          검증 메모 따로 두기
        </button>
        <button aria-pressed={mix} onClick={() => setMix(true)}>
          학습에 섞어 보기
        </button>
      </div>
      <div className="j-duo eval-grid">
        <section className="j-surface" aria-live="polite">
          <small>
            Trigram　 /　 학습 {mix ? 12 : 8}건 중 ‘오늘 나는’ {pool.length}건
          </small>
          <h2>오늘 나는 ___</h2>
          <div className="eval-meter">
            <span style={{ width: (apples / pool.length) * 100 + '%' }} />
          </div>
          <div className="j-row">
            <strong>
              사과를 {apples}/{pool.length}
            </strong>
            <strong>
              바나나를 {pool.length - apples}/{pool.length}
            </strong>
          </div>
          <div className="j-paper">
            <small>고객에게 보이는 1위 추천</small>
            <div>{mix ? '사과를 · 바나나를' : '바나나를'}</div>
          </div>
        </section>
        <section className="j-surface">
          <small>검증용 고객 메모　 /　 가상 기록 4건</small>
          {recent.map((text, i) => (
            <p key={text}>
              0{i + 1}　오늘 나는 <strong>{text.split(' ')[2]}</strong> {text.split(' ')[3]}
            </p>
          ))}
          <small>강조한 한 단어만 채점합니다. 마지막 동사는 제외합니다.</small>
        </section>
      </div>
      <div className="j-output" role="status">
        {mix
          ? '검증 정답을 미리 세니 두 후보가 공동 1위가 됩니다. 정답이 모두 목록에 들어가지만, 이미 답을 본 결과입니다.'
          : '기존 추천은 네 건 중 한 건과 일치합니다. 학습 때는 3/4, 검증에서는 1/4입니다. 모델은 그대로인데 새 메모에는 사과가 더 자주 나왔습니다.'}
      </div>
      <small>
        다음 단계에서는 검증 메모를 분리하고, 틀린 세 건에서 모델이 정답을 얼마나 낮게 평가했는지 살펴봅니다.
      </small>
    </>
  )
}

const frames = [
  {
    lines: [2, 3],
    title: '학습 기록만 세기',
    out: '사과를 × 1　바나나를 × 3',
    note: '학습 메모에서만 횟수를 셉니다. 이후 검증 메모를 읽을 때 이 숫자를 바꾸지 않습니다.',
  },
  {
    lines: [4, 5, 6, 7],
    title: '정답의 확률 찾기',
    out: '사과를 → 1 / 4 = 0.25',
    note: '첫 메모에서 고객이 쓴 ‘사과를’은 학습 때 네 번 중 한 번 나왔습니다. 추천 1위의 75% 대신 실제 단어의 25%를 읽습니다.',
  },
  {
    lines: [1, 8],
    title: '네 건의 손실 구하기',
    out: '2.000　0.415　2.000　2.000',
    note: '바나나를 쓴 두 번째 메모에서만 정답 확률이 75%라서 손실이 작습니다.',
  },
  {
    lines: [9, 10],
    title: '평균과 Perplexity',
    out: '1.604 3.04',
    note: '정답 확률이 절반이 될 때마다 손실이 1비트 늘어납니다. 네 손실을 더해 4로 나눈 값이 교차 엔트로피 H입니다. H는 약 1.604비트이고, 2를 H만큼 거듭제곱한 Perplexity는 약 3.04입니다.',
  },
]

function Editor({ steps }: { steps: StepState }) {
  const [file, open] = useState(files[0])
  const [line, select] = useState<number | null>(null)
  const { frame, controls } = useSteps(steps, frames.length, '코드')
  const current = frames[frame]
  function show(item: typeof file) {
    select(null)
    open(item)
  }
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        {files.map((item) => (
          <button key={item.name} aria-pressed={item === file} onClick={() => show(item)}>
            {item.name}
            <span className="j-role">{item.role}</span>
          </button>
        ))}
      </aside>
      <section className="j-editor">
        <SourceFile file={file} selected={line} inspect={select} highlighted={file === files[0] ? current.lines : []} />
        <section className="j-shell">
          <small>터미널　 /　 {frame === 3 ? '출력 예시' : '중간값 해설'}</small>
          <code>$ python evaluate.py</code>
          <div className="j-output" aria-live="polite">
            {current.out}
          </div>
          <div onClickCapture={() => show(files[0])}>{controls}</div>
        </section>
      </section>
      <section className="j-preview">
        <small>검증 과정　 /　 {frame + 1} of 4</small>
        <h2>{current.title}</h2>
        <p>{current.note}</p>
        <div className="j-paper">
          <small>검증 메모 01</small>
          <div>
            오늘 나는 <b>사과를</b> 산다
          </div>
        </div>
      </section>
    </div>
  )
}

function Results({ validation }: { validation: boolean }) {
  const rows = validation ? recent : today
  return (
    <div className="j-duo eval-grid" aria-live="polite">
      {models.map((model, i) => {
        const result = score(rows, i)
        return (
          <section key={model} className="j-surface">
            <div className="j-row">
              <strong>{model}</strong>
              <small>1위 추천 일치 {result.hits}/4</small>
            </div>
            <div className="j-paper">
              <small>메모장 추천</small>
              <div>
                오늘 나는 <b>{result.top}</b>
              </div>
            </div>
            <div className="eval-item">
              <small>실제 단어</small>
              <small>정답 확률</small>
              <small>손실(비트)</small>
            </div>
            {result.items.map(({ target, probability, loss }, j) => (
              <div key={j} className="eval-item">
                <span>{target}</span>
                <span>{probability * 100}%</span>
                <span>{loss.toFixed(3)}</span>
              </div>
            ))}
            <div className="j-row eval-total">
              <div>
                <small>교차 엔트로피</small>
                <b>{result.mean.toFixed(3)} 비트</b>
              </div>
              <div>
                <small>Perplexity</small>
                <b>{result.ppl.toFixed(2)}</b>
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}

function DeveloperLab({ stage, steps }: { stage: number; steps: StepState }) {
  const [validation, setValidation] = useState(false)
  const [decision, choose] = useState(-1)
  if (stage === 0) return <Split />
  if (stage === 1) return <Editor steps={steps} />
  if (stage === 2)
    return (
      <>
        <div className="j-choices">
          <button aria-pressed={!validation} onClick={() => setValidation(false)}>
            학습 메모 4건
          </button>
          <button aria-pressed={validation} onClick={() => setValidation(true)}>
            검증 메모 4건
          </button>
        </div>
        <small>
          ‘오늘 나는’으로 시작하는 메모만 채점합니다. 두 지표 모두 낮을수록 정답에 높은 확률을 줬다는 뜻입니다.
        </small>
        <Results validation={validation} />
        <div className="j-output" role="status">
          {validation
            ? '검증에서는 네 건 중 세 건이 사과입니다. 사과에 62.5%를 준 Bigram의 PPL이 1.82로 더 낮습니다. Trigram의 PPL은 3.04입니다.'
            : '학습에서는 바나나를 쓴 기록이 세 건입니다. Trigram의 PPL이 1.75로 더 낮습니다. ‘검증 메모 4건’을 눌러 순위가 유지되는지 확인하세요.'}
        </div>
      </>
    )
  return (
    <section className="j-surface">
      <small>출시 검토　 /　 ‘오늘 나는’ 다음 단어 추천</small>
      <h2>이번 검증만으로 모든 고객의 추천을 바꿔도 될까요?</h2>
      {models.map((model, i) => (
        <div className="eval-review" key={model}>
          <strong>{model}</strong>
          <span>학습 PPL {score(today, i).ppl.toFixed(2)}</span>
          <span>검증 PPL {score(recent, i).ppl.toFixed(2)}</span>
        </div>
      ))}
      <div className="j-output">
        학습 메모에서는 Trigram이, 검증 메모에서는 Bigram이 앞섭니다. PPL은 낮을수록 좋습니다.
      </div>
      <p>검증한 입력은 ‘오늘 나는’ 한 종류입니다. ‘어제 나는’이나 ‘내일 나는’에서도 같은 모델을 선택할 수 있을까요?</p>
      <div className="j-choices">
        {['Bigram 전면 적용', 'Trigram 전면 적용', '다른 문맥도 검증'].map((label, i) => (
          <button key={label} aria-pressed={decision === i} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </div>
      <div className="j-output" role="status">
        {[
          '이번 검증에서는 앞섰지만 시간에 따라 선호가 다른 고객에게도 유리한지는 확인하지 못했습니다.',
          '학습 점수는 좋지만 새 메모에서는 네 번 중 한 번만 맞혔습니다. 문맥이 길어도 항상 유리하지 않습니다.',
          '과제 완료 · Bigram을 우선 후보로 두고 시간대와 고객을 늘려 비교합니다. 최종 선택 후에는 따로 남긴 테스트 메모로 성능을 확인합니다.',
        ][decision] ?? '검증 범위와 점수를 함께 보고 출시 방침을 선택하세요.'}
      </div>
    </section>
  )
}

type EvaluationProps = {
  stage: number
  steps: StepState
  state: AssessmentState
  update: (patch: AssessmentState) => void
  reset: () => void
  release: Release
  screen?: 'first' | 'cause' | AssessmentState['stage']
}
export default function Evaluation({ stage, steps, state, update, reset, release, screen }: EvaluationProps) {
  return (
    <>
      {screen ? (
        <Assessment key={screen} state={state} update={update} release={release} />
      ) : (
        <>
          {stage === 0 && (
            <p>
              개발자　/　첫 선택을 검증하기 위해 학습에 쓰지 않은 메모를 따로 두고 같은 위치에서 두 모델을 채점합니다.
            </p>
          )}
          {!state.first && (
            <p>
              <a href={url(routes.indexOf('evaluation'))}>첫 기록이 없습니다. 모델 선택부터 시작하기 →</a>
            </p>
          )}
          <DeveloperLab stage={stage} steps={steps} />
        </>
      )}
      {(!screen || screen === 'finish') && <AssessmentRecord state={state} reset={reset} />}
    </>
  )
}
