import { chapters, quizChapterIds } from './chapters'

type Props = {
  /**
   * 실제로 마지막에 본 챕터. useProgress가 스크롤 이벤트에 맞춰 저장한다.
   * 없으면 "이어서 학습" 버튼을 노출하지 않는다.
   */
  lastView?: { chapterId: string; scrollTop: number }
  /** 라우팅용 이동 함수. 사이드바 클릭과 동일한 경로로 처리된다. */
  onNavigate: (hash: string) => void
}

/**
 * 첫 진입 · 로고 클릭 시 표시되는 시작 화면.
 * "이 서비스가 무엇인지", "왜 이 순서로 배우는지"를 소개하고 학습 흐름에 진입시키는 것이 목적.
 * 챕터 헤더 스타일과 톤을 그대로 물려받되, 챕터가 아니라 지도 성격이므로 진행 상태(방문 ✓·이해 ★)에는 참여하지 않는다.
 */
export function HomePage({ lastView, onNavigate }: Props) {
  const introChapter = chapters[0]
  const introIndex = 0
  const glossaryHash = 'glossary'

  // 실제로 마지막에 본 챕터가 있고, 그것이 도입이 아니면 "이어서 학습"을 노출한다.
  const continueChapter =
    lastView && lastView.chapterId !== introChapter.id
      ? chapters.find((c) => c.id === lastView.chapterId)
      : undefined
  const quizChapterCount = quizChapterIds.size

  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-eyebrow mono">AI Lab · 학습 지도</div>
        <h2 id="home-title" className="home-hero-title">
          하드웨어부터 이해하는 <span className="accent">LLM</span>
        </h2>
        <p className="home-hero-lead">
          챗봇이 어떻게 다음 단어를 골라내는지 <b>원리</b>부터, 그것을 실제로 <b>활용·검증하는 방법</b>까지 층별로 쌓아 올려 이해합니다.
          도입 지도를 포함한 {chapters.length}개 챕터 · {quizChapterCount}개 챕터의 확인 문제와 인터랙티브 실습,
          낯선 용어는 언제든 팝오버·사전으로 확인할 수 있어요.
        </p>
        <div className="home-hero-cta">
          <button
            type="button"
            className="primary home-cta-primary"
            onClick={() => onNavigate(introChapter.id)}
          >
            <span className="home-cta-label">처음부터 시작</span>
            <span className="mono home-cta-sub">
              {String(introIndex).padStart(2, '0')} · {introChapter.title}
            </span>
          </button>
          {continueChapter && (
            <button
              type="button"
              className="home-cta-secondary"
              onClick={() => onNavigate(continueChapter.id)}
            >
              <span className="home-cta-label">이어서 학습</span>
              <span className="mono home-cta-sub">
                최근 · {continueChapter.title}
              </span>
            </button>
          )}
          <button
            type="button"
            className="ghost home-cta-ghost"
            onClick={() => onNavigate(glossaryHash)}
          >
            용어 사전 열기 →
          </button>
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-why">
        <h3 id="home-why" className="home-section-title">왜 이 학습이 필요한가</h3>
        <div className="home-why-grid">
          <div className="card padded home-why-card">
            <div className="mono home-why-eyebrow">문제 01</div>
            <div className="home-why-headline">쓰긴 하지만, 어떻게 답하는지는 여전히 블랙박스</div>
            <p>
              "왜 이렇게 답했지?", "왜 갑자기 헛소리를 하지?" 매일 쓰는 도구인데도 원리를 모르면 결과에 끌려다니게 됩니다.
              내부에서 벌어지는 계산의 큰 그림을 잡으면 사용법과 한계가 함께 보입니다.
            </p>
          </div>
          <div className="card padded home-why-card">
            <div className="mono home-why-eyebrow">문제 02</div>
            <div className="home-why-headline">기술 결정에 참여하려면 어휘가 필요합니다</div>
            <p>
              "가중치가 크다", "GPU 대역폭에 걸린다", "컨텍스트가 짧다" 같은 표현이 실제 무엇을 뜻하는지 파악해야
              모델·인프라 선택, 비용 견적, 제품 스펙 논의에 자기 목소리를 낼 수 있습니다.
            </p>
          </div>
          <div className="card padded home-why-card">
            <div className="mono home-why-eyebrow">문제 03</div>
            <div className="home-why-headline">위에서 배우면 흩어지고, 아래에서 쌓으면 이어집니다</div>
            <p>
              "트랜스포머는 이렇습니다"부터 시작하면 어텐션·임베딩·양자화 같은 이름이 서로 따로 놀아 보입니다.
              전자 스위칭부터 순서대로 쌓으면 이 이름들이 하나의 흐름 위의 정거장이 됩니다.
            </p>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-what">
        <h3 id="home-what" className="home-section-title">이 서비스가 다루는 것</h3>
        <p className="home-section-lead dim">
          총 {chapters.length}개 챕터를 두 개 과정으로 나눠 쌓아 올립니다.
          앞은 계산 원리, 뒤는 그 계산을 실제로 <b>활용·검증</b>하는 방법입니다.
        </p>
        <ol className="home-roadmap">
          <li className="home-roadmap-item">
            <div className="mono home-roadmap-idx">01</div>
            <div className="home-roadmap-body">
              <div className="home-roadmap-title">하드웨어</div>
              <div className="dim home-roadmap-desc">
                트랜지스터 · 논리 게이트 · CPU/GPU · 메모리 계층 · 행렬 곱 · 정밀도
              </div>
            </div>
          </li>
          <li className="home-roadmap-item">
            <div className="mono home-roadmap-idx">02</div>
            <div className="home-roadmap-body">
              <div className="home-roadmap-title">신경망</div>
              <div className="dim home-roadmap-desc">
                뉴런 한 개의 계산 · 가중치와 활성값 · 학습·역전파 · 트랜스포머의 뼈대
              </div>
            </div>
          </li>
          <li className="home-roadmap-item">
            <div className="mono home-roadmap-idx">03</div>
            <div className="home-roadmap-body">
              <div className="home-roadmap-title">LLM 파이프라인</div>
              <div className="dim home-roadmap-desc">
                토크나이저 · 임베딩 · 어텐션 · MLP · 로짓과 샘플링
              </div>
            </div>
          </li>
          <li className="home-roadmap-item">
            <div className="mono home-roadmap-idx">04</div>
            <div className="home-roadmap-body">
              <div className="home-roadmap-title">통합</div>
              <div className="dim home-roadmap-desc">
                프롬프트 한 줄이 GPU 사이클로 번역되는 전체 여정 · 내 컴퓨터에서 직접 돌려 보기(로컬 LLM)
              </div>
            </div>
          </li>
          <li className="home-roadmap-item">
            <div className="mono home-roadmap-idx">05</div>
            <div className="home-roadmap-body">
              <div className="home-roadmap-title">활용과 검증</div>
              <div className="dim home-roadmap-desc">
                프롬프트 명세 · 평가와 회귀 · 컨텍스트 설계 · 도구 호출 · 에이전트 루프 · 권한과 승인 · 프롬프트 인젝션 대응
              </div>
            </div>
          </li>
        </ol>
      </section>

      <section className="home-section" aria-labelledby="home-how">
        <h3 id="home-how" className="home-section-title">어떻게 배우나요</h3>
        <div className="home-how-grid">
          <div className="home-how-item">
            <div className="home-how-icon" aria-hidden="true">◆</div>
            <div>
              <div className="home-how-title">직접 조작하는 실습</div>
              <div className="dim home-how-desc">
                슬라이더로 값을 옮기고 결과가 바뀌는 모습을 확인합니다. 가중치를 바꾸면 다음 토큰 확률이 어떻게 이동하는지 눈으로 봅니다.
              </div>
            </div>
          </div>
          <div className="home-how-item">
            <div className="home-how-icon" aria-hidden="true">?</div>
            <div>
              <div className="home-how-title">본문 안 팝오버 · 용어 사전</div>
              <div className="dim home-how-desc">
                본문의 <b>낯선 용어</b>를 클릭하면 역할·비유·한계까지 짧게 설명됩니다. 상세 사전으로 이어져 더 배울 수 있어요.
              </div>
            </div>
          </div>
          <div className="home-how-item">
            <div className="home-how-icon" aria-hidden="true">★</div>
            <div>
              <div className="home-how-title">확인 문제로 이해 저장</div>
              <div className="dim home-how-desc">
                도입을 뺀 {quizChapterCount}개 챕터 끝에 확인 문제가 있고, 모두 맞히면 이해도(★)에 저장됩니다.
                스크롤로만 방문(✓)한 것과 구분되어 사이드바에서 진행 상황을 볼 수 있어요.
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section home-cta-repeat" aria-label="시작 링크">
        <div className="card padded home-cta-repeat-card">
          <div>
            <div className="home-cta-repeat-title">
              준비되셨나요? 첫 챕터에서 시작해 봅시다.
            </div>
            <div className="dim home-cta-repeat-desc">
              언제든 좌측 상단의 <b>AI Lab</b> 로고를 눌러 이 화면으로 돌아올 수 있어요.
            </div>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => onNavigate(introChapter.id)}
          >
            시작하기 →
          </button>
        </div>
      </section>
    </div>
  )
}
