import { useState } from 'react'
import { LearningStart } from './components/LearningStart'
import { INPUTS, VOCAB, W1_INIT, computeState } from './viz/weightEngine'
import { chapters, quizChapterIds } from './chapters'

type Props = {
  lastView?: { chapterId: string; scrollTop: number }
  onNavigate: (hash: string) => void
  understood: ReadonlySet<string>
}

const examples = INPUTS.map((item) => {
  const result = computeState(item.x, W1_INIT)
  return {
    input: item.label.replaceAll('"', ''),
    values: result.probs.map((p) => p * 100),
    explanation: `이 문맥에서는 “${VOCAB[result.topIdx]}”의 가능성이 가장 높아요. 입력을 바꾸면 결과도 달라져요.`,
  }
})
const paths = [
  {
    id: 'transistor',
    title: '작은 스위치에서 시작해요',
    category: '하드웨어',
    desc: '전기 신호가 숫자가 되고, GPU에서 계산되기까지.',
    icon: '01',
  },
  {
    id: 'neuron',
    title: '숫자가 의미를 배우는 법',
    category: '신경망',
    desc: '가중치와 학습을 직접 움직이며 이해해요.',
    icon: '02',
  },
  {
    id: 'tokenizer',
    title: '다음 단어를 고르는 순간',
    category: 'LLM 파이프라인',
    desc: '문장이 토큰이 되고, 하나의 답으로 이어지는 과정.',
    icon: '03',
  },
  {
    id: 'full',
    title: '전체 흐름을 연결해요',
    category: '통합',
    desc: '처음부터 끝까지 살펴보고 내 컴퓨터에 적용해요.',
    icon: '04',
  },
  {
    id: 'prompt-spec',
    title: '이해를 실제 활용으로',
    category: '활용과 검증',
    desc: '프롬프트부터 하네스 첫걸음, 평가와 안전한 실행까지.',
    icon: '05',
  },
  { id: 'reliability', title: '한국어 업무에 적용해요', category: '실전 설계', desc: '사실 확인·검색 평가부터 비용·운영·하네스 복구까지.', icon: '06' },
]

export function HomePage({ lastView, onNavigate, understood }: Props) {
  const [selected, setSelected] = useState(0)
  const example = examples[selected]
  const recent = lastView ? chapters.find((c) => c.id === lastView.chapterId) : undefined
  return (
    <div className="home">
      <div className="home-intro-grid">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-eyebrow"><span className="hero-eyebrow-line" aria-hidden="true" /> 원리를 이해하는 가장 가까운 방법</div>
          <h1 id="home-title" className="home-hero-title">
            AI의 원리,
            <br />
            <span className="accent">직접 만지며 이해해요.</span>
          </h1>
          <p className="home-hero-lead">
            작은 스위치부터 다음 단어를 고르는 순간까지, 복잡했던 AI를 눈에 보이는 경험으로 바꿔보세요.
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
            <div><strong>{chapters.length}<span>개</span></strong><span>연결된 챕터</span></div>
            <div><strong>3<span>단계</span></strong><span>원리에서 실전까지</span></div>
            <div><strong>{quizChapterIds.size}<span>장</span></strong><span>이해 확인 문제</span></div>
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
              실제 계산 실습으로 이어가기 →
            </button>
          </div>
        </section>
      </div>
      <LearningStart onNavigate={onNavigate} understood={understood} />
      <section className="home-section" aria-labelledby="home-paths">
        <div className="home-section-heading">
          <div>
            <span className="eyebrow-label">나의 학습 여정</span>
            <h2 id="home-paths" className="home-section-title">
              어디부터 배워볼까요?
            </h2>
          </div>
          <span className="dim">도입 포함 {chapters.length}개 챕터</span>
        </div>
        <div className="learning-paths">
          {paths.map((path) => {
            const lessons = chapters.filter(c => c.group === path.category)
            const total = lessons.filter(c => c.hasQuiz).length
            const completed = lessons.filter(c => c.hasQuiz && understood.has(c.id)).length
            return (
            <button
              type="button"
              className="path-card"
              key={path.id}
              onClick={() => onNavigate(path.id)}
            >
              <span className="path-number">{path.icon}</span>
              <span className="path-copy">
                <span className="path-category">
                  {path.category} · {lessons.length}개
                  챕터
                </span>
                <strong>{path.title}</strong>
                <span>{path.desc}</span>
              </span>
              <span className="path-progress">
                {completed} / {total}
                <small>이해 완료</small>
              </span>
              <span className="path-meter" aria-hidden="true"><span style={{ width: `${total ? completed / total * 100 : 0}%` }} /></span>
              <span className="path-arrow" aria-hidden="true">
                →
              </span>
            </button>
          )})}
        </div>
      </section>
      <aside className="harness-bridge home-harness-entry" aria-label="하네스 입문 안내"><p><strong>하네스가 궁금한가요?</strong> AI의 제안이 실제 저장과 검증으로 이어지는 과정을 공지 예시로 배워보세요.</p><button type="button" className="text-action" onClick={() => onNavigate('harness-basics')}>코드 없이 하네스 첫걸음 →</button></aside>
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
            <p>입력과 가중치를 움직이며 계산의 변화를 확인해요.</p>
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
              {quizChapterIds.size}개 챕터의 확인 문제로 배운 내용을 정리해요. 진도는 이 기기에
              저장돼요.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
