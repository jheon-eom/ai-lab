import { ChapterHeader } from '../components/ChapterHeader'
import { chapters } from './index'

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
  },
}

type Path = { title: string; forWhom: string; steps: string[]; start: string }

const PATHS: Path[] = [
  { title: '하네스가 처음이라면', forWhom: 'AI가 말만 하는 것을 넘어 실제 일을 하는 원리가 궁금할 때. 코드를 몰라도 공지 저장 예시부터 시작할 수 있어요.', steps: ['첫걸음', '도구 실행', '반복과 기억', '권한과 승인', '복구와 검증'], start: 'harness-basics' },
  {
    title: '처음부터 차례로',
    forWhom: '원리부터 쌓고 싶을 때. 이 코스가 권하는 기본 순서입니다.',
    steps: ['하드웨어', '신경망', 'LLM 파이프라인', '통합', '활용과 검증', '실전 설계'],
    start: 'transistor',
  },
  {
    title: '모델 원리만 먼저',
    forWhom: '하드웨어는 나중에 보고, 모델이 어떻게 답을 만드는지부터 알고 싶을 때.',
    steps: ['신경망', 'LLM 파이프라인', '통합'],
    start: 'neuron',
  },
  {
    title: '활용부터',
    forWhom: '당장 프롬프트·평가·도구를 다뤄야 할 때. 낯선 용어는 팝오버와 원리 장 링크로 채웁니다.',
    steps: ['활용과 검증', '실전 설계'],
    start: 'prompt-spec',
  },
]

export function IntroChapter() {
  // '시작' 그룹(이 장)을 뺀 나머지를 레지스트리 순서대로 묶는다.
  const groups: { name: string; items: { id: string; title: string; index: number }[] }[] = []
  chapters.forEach((c, index) => {
    if (index === 0) return
    const last = groups[groups.length - 1]
    const item = { id: c.id, title: c.title, index }
    if (last && last.name === c.group) last.items.push(item)
    else groups.push({ name: c.group, items: [item] })
  })
  // 아래에서 위로 쌓는다는 점이 보이도록, 화면에는 위층부터 그린다.
  const stacked = [...groups].reverse()

  return (
    <>
      <ChapterHeader
        eyebrow="00 · 시작"
        title="전자 하나가 왜 문장을 만들 수 있는가"
        lead="이 코스는 LLM이 사용자의 프롬프트에 답하는 과정을, 실리콘 위의 전자 스위칭에서 출발해 토큰이 튀어나올 때까지 한 층씩 쌓아 올려 이해합니다. 그리고 그렇게 돌아가는 모델을 실제로 쓰고 검증하는 방법까지 이어 갑니다."
      />

      <section className="section">
        <div className="card padded">
          <div className="hstack" style={{ marginBottom: 14 }}>
            <span className="chip accent">core idea</span>
            <span className="mono dim" style={{ fontSize: 12 }}>hardware → math → model → token → use</span>
          </div>
          <p style={{ margin: 0 }}>
            LLM은 "언어를 이해하는 마법"이 아니라, <b className="accent">엄청난 양의 곱셈과 덧셈</b>입니다.
            그 곱셈과 덧셈은 결국 <b>트랜지스터의 on/off</b>로 실행됩니다. 이 코스는 그 다리를 놓습니다.
          </p>
        </div>
      </section>

      <section id="intro-map" className="section">
        <h2>코스 지도 — 아래에서 위로 쌓습니다</h2>
        <p>
          맨 아래 하드웨어부터 실전 설계까지 {groups.length}개 영역입니다. 각 층은 바로 아래층이 만든 것을 가져다 씁니다.
          챕터 이름을 누르면 그 장으로 이동합니다.
        </p>
        <ol className="intro-stack" aria-label={`코스 지도: ${stacked.map(g => g.name).join(', ')}`}>
          {stacked.map((g, i) => {
            const guide = GROUP_GUIDE[g.name]
            const level = groups.length - i
            return (
              <li key={g.name} className="intro-layer">
                <div className="intro-layer-rail" aria-hidden="true">
                  <span className="mono intro-layer-level">{level}층</span>
                </div>
                <div className="intro-layer-body">
                  <div className="intro-layer-title">{g.name}</div>
                  {guide ? <div className="dim intro-layer-question">{guide.question}</div> : null}
                  <div className="intro-layer-chapters">
                    {g.items.map((c) => (
                      <a key={c.id} className="intro-chapter-link" href={`#${c.id}`}>
                        <span className="mono intro-chapter-idx">{String(c.index).padStart(2, '0')}</span>
                        {c.title}
                      </a>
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
          차례로 읽는 것을 권하지만, 필요에 따라 중간에서 시작해도 됩니다. 뒤 장은 앞 장의 개념을 쓰되,
          모르는 용어는 본문에서 바로 눌러 확인할 수 있습니다.
        </p>
        <div className="intro-paths">
          {PATHS.map((path) => (
            <div key={path.title} className="card intro-path">
              <div className="intro-path-title">{path.title}</div>
              <div className="dim intro-path-for">{path.forWhom}</div>
              <div className="mono intro-path-steps">{path.steps.join(' → ')}</div>
              <a className="intro-path-start" href={`#${path.start}`}>
                여기서 시작 →
              </a>
            </div>
          ))}
        </div>
      </section>

      <section id="intro-how" className="section">
        <h2>학습 방식</h2>
        <p>
          각 챕터에는 <b>직접 조작할 수 있는 실습</b>이 하나 이상 있습니다.
          숫자를 바꿔 보고, 벡터를 움직여 보고, softmax의 온도를 낮춰 보세요. 바꾸기 전에 결과를 먼저 예측해 보면 더 오래 남습니다.
        </p>
        <div className="card padded">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li><b>학습 목표</b> — 각 장 맨 위에서 이 장을 마치면 무엇을 설명할 수 있어야 하는지 먼저 봅니다.</li>
            <li><b>먼저 예측</b> — 실습 앞의 "먼저 예측해 보세요" 질문에 답을 정해 두고 실습으로 확인합니다.</li>
            <li><b>용어</b> — 밑줄 친 용어를 누르면 짧은 설명이 뜨고, 용어 사전으로 이어집니다.</li>
            <li><b>현재 위치</b> — 본문 위쪽의 얇은 막대가 지금 읽는 섹션과 남은 분량을 보여 줍니다. 누르면 섹션 목록이 열립니다.</li>
            <li><b>확인 문제</b> — 장 끝의 문제를 모두 맞히면 이해(★)로 저장됩니다. 보기 순서는 풀 때마다 바뀌고, 틀리면 정답 대신 관련 설명으로 돌아가는 링크가 먼저 나옵니다.</li>
            <li><b>심화</b> — 접혀 있는 심화 섹션은 건너뛰어도 다음 장을 읽는 데 지장이 없습니다.</li>
          </ul>
        </div>
      </section>
    </>
  )
}
