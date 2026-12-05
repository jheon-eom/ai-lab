import { ChapterHeader } from '../components/ChapterHeader'
import { learningPaths } from '../learning/paths'
import { courseStages, stageOf } from '../learning/stages'
import { useLearningPath } from '../learning/useLearningPath'
import { chapters } from './index'

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * 그룹별 한 줄 안내. 챕터 목록 자체는 레지스트리에서 가져오므로, 장을 추가해도 지도가 어긋나지 않는다.
 * question은 그 층이 답하는 질문, feeds는 바로 위층이 이 층에서 무엇을 가져다 쓰는지.
 */
const GROUP_GUIDE: Record<string, { question: string; feeds?: string }> = {
  '실전 설계': { question: '한국어 업무에서 답을 믿어도 되는지 판단하고, 검색·모델·비용을 어떻게 설계할까?' },
  하드웨어: {
    question: '곱셈과 덧셈은 물리적으로 어떻게 실행되고, 무엇이 속도를 정하는가?',
    feeds: '위층의 모든 계산은 결국 여기의 행렬 곱과 메모리 읽기로 실행됩니다.',
  },
  신경망: {
    question: '숫자를 곱하고 더하는 것만으로 어떻게 무언가를 배우는가?',
    feeds: '학습으로 정해진 가중치와 블록 구조가 위층의 파이프라인을 이룹니다.',
  },
  'LLM 파이프라인': {
    question: '문장이 들어와 다음 토큰이 나오기까지 어떤 단계를 거치는가?',
    feeds: '다섯 단계를 한 줄로 이으면 위층의 전체 흐름이 됩니다.',
  },
  통합: {
    question: '프롬프트 한 줄이 실제로 얼마의 시간과 메모리를 쓰고, 내 컴퓨터에서도 돌릴 수 있는가?',
    feeds: '이렇게 돌아가는 모델에게 일을 시키는 방법이 위층입니다.',
  },
  '활용과 검증': {
    question: '모델에게 일을 제대로 시키고, 결과를 검증하고, 잘못된 행동을 막으려면 무엇이 필요한가?',
    feeds: '여기서 익힌 명세·평가·권한 설계를 한국어 업무 사례에 맞춰 적용하는 것이 위층입니다.',
  },
}

/** LLM을 쓰다 보면 실제로 부딪히는 질문 가운데, 답이 하드웨어 장에 있는 것. */
const HARDWARE_QUESTIONS = [
  {
    question: '왜 AI에는 GPU가 필요할까?',
    answer:
      '다음 단어 하나를 만들 때마다 수십억 번의 곱셈과 덧셈이 필요합니다. GPU는 이 계산을 수천 개의 작은 코어로 한꺼번에 처리합니다.',
    chapters: ['cpu-gpu'],
  },
  {
    question: '왜 같은 모델도 4비트로 줄이면 노트북에서 돌아갈까?',
    answer:
      '8B 모델은 숫자 하나를 16비트로 저장하면 가중치만 약 16GB지만, 4비트로 줄이면 5GB 안팎이 되어 16GB 메모리 노트북에도 들어갑니다.',
    chapters: ['precision', 'local-llm'],
  },
  {
    question: '왜 대화가 길어질수록 답이 느려지고 메모리를 더 쓸까?',
    answer:
      '모델은 앞에서 나온 단어들의 정보를 메모리에 쌓아 두고(KV 캐시), 새 단어를 만들 때마다 그것을 다시 읽습니다. 대화가 길수록 쌓이는 양도, 읽는 양도 늘어납니다.',
    chapters: ['memory', 'full'],
  },
]

function ChapterLink({ id }: { id: string }) {
  const index = chapters.findIndex((c) => c.id === id)
  return (
    <a className="intro-chapter-link" href={`#${id}`}>
      <span className="mono intro-chapter-idx">{pad(index)}</span>
      {chapters[index]?.title}
    </a>
  )
}

/** 홈과 같은 경로 목록. 고르면 기억해서 각 장 끝의 「선택한 학습 경로」 안내가 그 경로를 따른다. */
function ReadingPaths() {
  const { path: current, selectPath } = useLearningPath()
  return (
    <div className="intro-paths">
      {learningPaths.map((path) => {
        // The reader is already on the intro, so a path that begins here starts at its next chapter.
        const startId = path.chapters[0] === 'intro' ? path.chapters[1] : path.chapters[0]
        const startIndex = chapters.findIndex((c) => c.id === startId)
        const selected = current?.id === path.id
        return (
          <div key={path.id} className={`card intro-path${selected ? ' selected' : ''}`}>
            <div className="intro-path-title">
              {path.label}
              {selected ? <span className="intro-path-current">지금 고른 경로</span> : null}
            </div>
            <div className="dim intro-path-for">{path.outcome}</div>
            <div className="mono intro-path-steps">
              {path.chapters.length}장 · 시작: {pad(startIndex)} {chapters[startIndex]?.title}
            </div>
            <a className="intro-path-start" href={`#${startId}`} onClick={() => selectPath(path.id)}>
              이 경로로 시작 →
            </a>
          </div>
        )
      })}
    </div>
  )
}

export function IntroChapter() {
  // '시작' 그룹(이 장)을 뺀 나머지를 레지스트리 순서대로 묶는다.
  const groups: { name: string; items: string[] }[] = []
  chapters.forEach((c, index) => {
    if (index === 0) return
    const last = groups[groups.length - 1]
    if (last && last.name === c.group) last.items.push(c.id)
    else groups.push({ name: c.group, items: [c.id] })
  })
  // 아래에서 위로 쌓는다는 점이 보이도록, 화면에는 위층부터 그린다.
  const stacked = [...groups].reverse()
  // 예: "1~4층은 1단계 원리, 5층은 2단계 활용과 검증, 6층은 3단계 실전 설계"
  const stageLegend = courseStages
    .map((stage, i) => {
      const levels = groups.flatMap((g, level) => (stage.groups.includes(g.name) ? [level + 1] : []))
      const range = levels.length > 1 ? `${levels[0]}~${levels[levels.length - 1]}층` : `${levels[0]}층`
      return `${range}은 ${i + 1}단계 ${stage.name}`
    })
    .join(', ')

  return (
    <>
      <ChapterHeader
        eyebrow="00 · 시작"
        title="스위치를 켜고 끄는 일이 어떻게 문장이 될까"
        lead="이 코스는 LLM(대형 언어 모델)이 사용자의 프롬프트에 답하는 과정을, 트랜지스터라는 작은 스위치에서 출발해 다음 단어(토큰)가 나올 때까지 한 층씩 쌓아 올려 이해합니다. 그리고 그렇게 돌아가는 모델을 실제로 쓰고 검증하는 방법까지 이어 갑니다."
      />

      <section className="section">
        <div className="card padded">
          <div className="hstack" style={{ marginBottom: 14 }}>
            <span className="chip accent">핵심</span>
            <span className="mono dim" style={{ fontSize: 12 }}>하드웨어 → 계산 → 모델 → 다음 단어 → 활용</span>
          </div>
          <p style={{ margin: 0 }}>
            LLM은 "언어를 이해하는 마법"이 아니라, <b className="accent">엄청난 양의 곱셈과 덧셈</b>입니다.
            그 곱셈과 덧셈은 결국 <b>트랜지스터가 켜지고 꺼지는 일(on/off)</b>로 실행됩니다. 이 코스는 그 다리를 놓습니다.
          </p>
        </div>
      </section>

      <section id="intro-why" className="section">
        <h2>하드웨어를 알면 풀리는 질문</h2>
        <p>LLM을 쓰다 보면 부딪히는 질문 가운데 상당수는 하드웨어 장에서 답이 나옵니다.</p>
        <ul className="intro-why">
          {HARDWARE_QUESTIONS.map((item) => (
            <li key={item.question} className="card intro-why-item">
              <div className="intro-why-question">{item.question}</div>
              <p className="dim intro-why-answer">{item.answer}</p>
              <div className="intro-layer-chapters">
                {item.chapters.map((id) => (
                  <ChapterLink key={id} id={id} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="intro-map" className="section">
        <h2>코스 지도 — 아래에서 위로 쌓습니다</h2>
        <p>
          맨 아래 하드웨어부터 실전 설계까지 {groups.length}개 층입니다. {stageLegend}로, 홈의 단계 구분과
          같습니다. 각 층은 바로 아래층이 만든 것을 가져다 씁니다. 장 이름을 누르면 그 장으로 이동합니다.
        </p>
        <ol className="intro-stack" aria-label={`코스 지도: ${stacked.map(g => g.name).join(', ')}`}>
          {stacked.map((g, i) => {
            const guide = GROUP_GUIDE[g.name]
            const level = groups.length - i
            const stage = stageOf(g.name)
            return (
              <li key={g.name} className="intro-layer">
                <div className="intro-layer-rail" aria-hidden="true">
                  <span className="mono intro-layer-level">{level}층</span>
                  {stage ? <span className="intro-layer-stage">{stage.step}단계</span> : null}
                </div>
                <div className="intro-layer-body">
                  <div className="intro-layer-title">{g.name}</div>
                  {guide ? <div className="dim intro-layer-question">{guide.question}</div> : null}
                  <div className="intro-layer-chapters">
                    {g.items.map((id) => (
                      <ChapterLink key={id} id={id} />
                    ))}
                  </div>
                  {guide?.feeds ? (
                    <div className="mono intro-layer-feeds">
                      <span aria-hidden="true">↑ </span>
                      {guide.feeds}
                    </div>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <section id="intro-paths" className="section">
        <h2>어떤 순서로 읽을까</h2>
        <p>
          경로를 고르면 각 장 끝에서 그 경로의 다음 장을 안내합니다. 홈에서 고르는 경로와 같은 목록이고, 고른 경로는
          이 탭을 닫기 전까지 기억합니다. 경로를 고르지 않고 사이드바 순서대로 읽어도 됩니다.
        </p>
        <ReadingPaths />
      </section>

      <section id="intro-how" className="section">
        <h2>학습 방식</h2>
        <p>각 장은 홈에서 소개한 네 단계로 읽으면 됩니다.</p>
        <div className="card padded">
          <ol className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li><b>핵심 설명 읽기</b> — 장 맨 위의 학습 목표에서 이 장을 마치면 무엇을 설명할 수 있어야 하는지 먼저 봅니다.</li>
            <li><b>실습에서 바꿔보기</b> — 각 장에는 직접 조작하는 실습이 있습니다. 바꾸기 전에 결과를 먼저 예측해 보면 더 오래 남습니다. 대부분의 장은 실습 앞에 "먼저 예측해 보세요" 질문을 둡니다.</li>
            <li><b>확인 문제 풀기</b> — 장 끝의 문제를 모두 맞히면 이해(★)로 저장됩니다. 틀리면 관련 설명으로 돌아가 다시 읽을 수 있습니다.</li>
            <li><b>내 말로 설명하기</b> — 장 끝의 선택 과제에 선택지 없이 답해 보고, 함께 나오는 기준과 비교합니다.</li>
          </ol>
        </div>
        <p className="dim">
          밑줄 친 용어를 누르면 짧은 설명이 뜹니다. 본문 위쪽의 얇은 막대는 지금 읽는 섹션을 보여 줍니다. 접혀 있는
          심화는 건너뛰어도 다음 장을 읽는 데 지장이 없습니다.
        </p>
      </section>
    </>
  )
}
