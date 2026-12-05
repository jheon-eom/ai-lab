import { useState } from 'react'
import { LearningStart } from './components/LearningStart'
import { INPUTS, VOCAB, W1_INIT, computeState } from './viz/weightEngine'
import { chapters, quizChapterIds } from './chapters'

type Props = {
  lastView?: { chapterId: string; scrollTop: number }
  onNavigate: (hash: string) => void
  understood: ReadonlySet<string>
}

const pct = (p: number) => `${Math.round(p * 100)}%`
const pad = (n: number) => String(n).padStart(2, '0')

const results = INPUTS.map((item) => computeState(item.x, W1_INIT))

// Each choice should teach one thing the bars don't already show. The sentence is picked
// from the numbers, so it stays true if the example weights in weightEngine change.
function insight(probs: number[], topIdx: number) {
  const [first, second] = [...probs].sort((a, b) => b - a)
  const top = `“${VOCAB[topIdx]}” ${pct(probs[topIdx])}`
  if (first - second < 0.1) {
    return `${probs.map(pct).join(' · ')}로 비슷해요. 문맥이 주는 단서가 약하면 확률이 고르게 퍼져요.`
  }
  if (topIdx !== results[0].topIdx) {
    return `입력만 바꿨는데 1등이 ${top}로 바뀌었어요. 계산 방식은 그대로고, 문맥이 결과를 바꿔요.`
  }
  return `1등은 ${top}지만, 나머지도 0%가 아니에요. 모델은 정답을 아는 게 아니라 모든 후보에 확률을 매겨요.`
}

const examples = INPUTS.map((item, i) => ({
  input: item.label.replaceAll('"', ''),
  values: results[i].probs.map((p) => p * 100),
  explanation: insight(results[i].probs, results[i].topIdx),
}))

const weightLabIndex = chapters.findIndex((c) => c.id === 'neuron')
const weightLabLabel = `이 계산 직접 바꿔 보기 · ${pad(weightLabIndex)} ${chapters[weightLabIndex]?.title ?? ''} →`

// The hero's stage count and the course map below both come from this list.
const stages = [
  { name: '원리', groups: ['하드웨어', '신경망', 'LLM 파이프라인', '통합'] },
  { name: '활용과 검증', groups: ['활용과 검증'] },
  { name: '실전 설계', groups: ['실전 설계'] },
]

const paths = [
  {
    id: 'transistor',
    title: '작은 스위치에서 시작해요',
    category: '하드웨어',
    desc: '전기 신호가 숫자가 되고, GPU에서 계산되기까지.',
  },
  {
    id: 'neuron',
    title: '숫자가 의미를 배우는 법',
    category: '신경망',
    desc: '모델 속 숫자를 직접 움직이며 학습을 이해해요.',
  },
  {
    id: 'tokenizer',
    title: '다음 단어를 고르는 순간',
    category: 'LLM 파이프라인',
    desc: '문장이 숫자 조각(토큰)이 되고, 하나의 답으로 이어지는 과정.',
  },
  {
    id: 'full',
    title: '전체 흐름을 연결해요',
    category: '통합',
    desc: '처음부터 끝까지 살펴보고 내 컴퓨터에 적용해요.',
  },
  {
    id: 'prompt-spec',
    title: '이해를 실제 활용으로',
    category: '활용과 검증',
    desc: '프롬프트 작성부터 평가, 도구 실행과 안전장치까지.',
  },
  {
    id: 'reliability',
    title: '한국어 업무에 적용해요',
    category: '실전 설계',
    desc: '사실 확인·검색 평가부터 비용·운영·중단 뒤 복구까지.',
  },
]

// Same numbers as the sidebar, so a card can be matched to the chapters it opens.
function chapterRange(group: string) {
  const idx = chapters.flatMap((c, i) => (c.group === group ? [i] : []))
  return `${pad(idx[0])}~${pad(idx[idx.length - 1])}`
}

export function HomePage({ lastView, onNavigate, understood }: Props) {
  const [selected, setSelected] = useState(0)
  const example = examples[selected]
  const recent = lastView ? chapters.find((c) => c.id === lastView.chapterId) : undefined
  // A first-time reader would see "0 / N" on every card, so progress waits for a first pass.
  const hasRecord = [...understood].some((id) => quizChapterIds.has(id))

  const renderPath = (path: (typeof paths)[number]) => {
    const lessons = chapters.filter((c) => c.group === path.category)
    const total = lessons.filter((c) => c.hasQuiz).length
    const completed = lessons.filter((c) => c.hasQuiz && understood.has(c.id)).length
    return (
      <button type="button" className="path-card" key={path.id} onClick={() => onNavigate(path.id)}>
        <span className="path-number" aria-hidden="true">
          {chapterRange(path.category)}
        </span>
        <span className="path-copy">
          <span className="path-category">
            {path.category} · {lessons.length}장
          </span>
          <strong>{path.title}</strong>
          <span>{path.desc}</span>
        </span>
        {hasRecord && (
          <>
            <span className="path-progress">
              {completed} / {total}
              <small>이해 완료</small>
            </span>
            <span className="path-meter" aria-hidden="true">
              <span style={{ width: `${total ? (completed / total) * 100 : 0}%` }} />
            </span>
          </>
        )}
        <span className="path-arrow" aria-hidden="true">
          →
        </span>
      </button>
    )
  }

  return (
    <div className="home">
      <div className="home-intro-grid">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-eyebrow"><span className="hero-eyebrow-line" aria-hidden="true" /> 하드웨어부터 이해하는 AI</div>
          <h1 id="home-title" className="home-hero-title">
            AI의 원리,
            <br />
            <span className="accent">직접 만지며 이해해요.</span>
          </h1>
          <p className="home-hero-lead">
            트랜지스터 스위치 하나에서 시작해, LLM이 다음 단어를 고르는 순간까지 한 층씩 쌓아 올려요.
            그다음엔 업무에 안전하게 쓰는 법으로 이어져요. 배경지식은 없어도 돼요.
          </p>
          <div className="home-hero-cta">
            <button
              type="button"
              className={`home-cta-primary ${recent ? 'ghost' : 'primary'}`}
              onClick={() => onNavigate('intro')}
            >
              <span className="home-cta-label">
                처음부터 시작하기 <span aria-hidden="true">→</span>
              </span>
            </button>
            {recent && (
              <button
                type="button"
                className="primary home-cta-secondary"
                onClick={() => onNavigate(recent.id)}
              >
                <span className="home-cta-label">
                  이어서 학습 <span aria-hidden="true">→</span>
                </span>
                <span className="home-cta-sub">{recent.title}</span>
              </button>
            )}
          </div>
          <p className="home-hero-note">회원가입 없이 시작하고, 내 기기에 진도를 남겨요.</p>
          <div className="home-at-a-glance" aria-label="학습 구성">
            <div><strong>{chapters.length}<span>장</span></strong><span>하나로 이어진 과정</span></div>
            <div><strong>{stages.length}<span>단계</span></strong><span>원리에서 실전까지</span></div>
            <div><strong>{quizChapterIds.size}<span>장</span></strong><span>확인 문제 포함</span></div>
          </div>
        </section>

        <section className="first-experiment" aria-labelledby="experiment-title">
          <div className="experiment-heading">
            <div>
              <span className="eyebrow-label"><span className="experiment-live-dot" aria-hidden="true" /> 먼저, 작은 발견 하나</span>
              <h2 id="experiment-title">다음에는 어떤 말이 올까요?</h2>
            </div>
            <span className="experiment-tag">직접 눌러보세요</span>
          </div>
          <div className="experiment-body">
            <div className="experiment-input">
              <p>문장의 시작을 골라보세요.</p>
              <div className="example-choices" role="group" aria-label="문장 선택">
                {examples.map((item, i) => (
                  <button
                    type="button"
                    key={item.input}
                    aria-pressed={i === selected}
                    onClick={() => setSelected(i)}
                  >
                    {item.input}
                  </button>
                ))}
              </div>
              <div className="example-sentence">
                {example.input} <span>···</span>
              </div>
              <span className="example-arrow" aria-hidden="true">
                →
              </span>
            </div>
            <div className="experiment-output" role="group" aria-label="다음 단어 확률">
              {VOCAB.map((word, i) => (
                <div
                  className={`example-result ${example.values[i] === Math.max(...example.values) ? 'winner' : ''}`}
                  key={word}
                >
                  <span>{word}</span>
                  <div className="example-track">
                    <div style={{ width: `${example.values[i]}%` }} />
                  </div>
                  <strong>
                    {example.values[i].toFixed(1)}
                    <small>%</small>
                  </strong>
                </div>
              ))}
            </div>
          </div>
          <p className="experiment-insight" aria-live="polite">
            {example.explanation}
          </p>
          <div className="experiment-footer">
            <span>작은 신경망이 계산한 확률이에요. 실제 LLM의 예측과는 달라요.</span>
            <button
              type="button"
              className="text-action"
              onClick={() => onNavigate('neuron::weight-lab')}
            >
              {weightLabLabel}
            </button>
          </div>
        </section>
      </div>
      <LearningStart onNavigate={onNavigate} understood={understood} />
      <section className="home-section" aria-labelledby="home-paths">
        <div className="home-section-heading">
          <div>
            <span className="eyebrow-label">전체 과정 지도</span>
            <h2 id="home-paths" className="home-section-title">
              세 단계로 쌓아 올려요
            </h2>
          </div>
          <span className="dim">도입 포함 {chapters.length}장</span>
        </div>
        <div className="course-stages">
          {stages.map((stage, i) => (
            <div className="course-stage" key={stage.name}>
              <h3 className="course-stage-title">
                {i + 1}단계 · {stage.name}
              </h3>
              <div className="learning-paths">
                {paths.filter((path) => stage.groups.includes(path.category)).map(renderPath)}
              </div>
            </div>
          ))}
        </div>
      </section>
      <aside className="harness-bridge home-harness-entry" aria-label="하네스 입문 안내"><p><strong>하네스가 궁금한가요?</strong> AI의 제안을 실제 작업으로 잇고, 해도 되는 일인지와 제대로 됐는지를 확인하는 실행 장치예요. 회의 공지를 저장하는 예시로 따라가요.</p><button type="button" className="text-action" onClick={() => onNavigate('harness-basics')}>코드 없이 하네스 첫걸음 →</button></aside>
      <section className="home-section learning-support" aria-labelledby="home-support">
        <h2 id="home-support" className="home-section-title">
          혼자 배워도, 막히지 않도록.
        </h2>
        <div className="support-grid">
          <div>
            <span className="support-icon" aria-hidden="true">
              ↔
            </span>
            <h3>바꾸면 바로 보여요</h3>
            <p>입력과 숫자를 바꿔 가며 계산 결과가 어떻게 달라지는지 확인해요.</p>
          </div>
          <div>
            <span className="support-icon" aria-hidden="true">
              Aa
            </span>
            <h3>낯선 말은 그 자리에서</h3>
            <p>본문의 용어를 누르면 쉬운 설명이 열려요.</p>
            <button type="button" className="text-action" onClick={() => onNavigate('glossary')}>
              용어 사전 보기 →
            </button>
          </div>
          <div>
            <span className="support-icon" aria-hidden="true">
              ✓
            </span>
            <h3>이해한 만큼 차곡차곡</h3>
            <p>
              {quizChapterIds.size}장의 확인 문제로 배운 내용을 정리해요. 진도는 이 기기에
              저장돼요.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
