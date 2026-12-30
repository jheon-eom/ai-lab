# Vibe Coding Lab · LLM 원리로 배우는 실무 판단

**[Vibe Coding Lab](https://vibecoding-lab.pages.dev/)** · **[1장부터 읽기](https://vibecoding-lab.pages.dev/#course/chapter/request/start)** · [8부 35장 목차](https://vibecoding-lab.pages.dev/#course/catalog) · [최종 운영 문서](https://vibecoding-lab.pages.dev/#course/chapter/workflow/6)

35개 장에서 업무 상황, 가설, 내부 원리, 교육용 코드, 비교 실험과 새 업무 적용을 읽습니다. 장별 참고서와 실험실을 열고 읽던 문단으로 돌아올 수 있습니다. 수치는 교육용 가정이며 실제 API를 호출하지 않습니다.

- [25장 스킬, 26장 MCP, 31장 에이전트 환경 설계](docs/ai-lab/agent-environment.md)의 학습 흐름과 비교 과제를 확인할 수 있습니다.
- `npm install` 후 `npm run dev -- --port 5186`으로 실행하고 [로컬 메인](http://127.0.0.1:5186/)을 엽니다. `/#course`도 같은 화면입니다.
- 서버 실행 중 `npm run test:course`, `npm run test:delegation`, `npm run test:course-system`으로 확인합니다. 포트가 다르면 로컬 서버 주소를 BASE로 지정합니다.
- 전체 본문은 `npm run test:chapters`, 순차 이동과 35장 Markdown 다운로드는 `npm run test:sequence`로 검사합니다.
- 상단 검색이나 `/`로 자료를 찾습니다. ‘gather’를 검색하면 [23장 코드 문단](https://vibecoding-lab.pages.dev/#course/chapter/delegation/4)으로 이동합니다. 본문을 읽은 뒤에는 홈과 목차에서 이어 읽기를 선택할 수 있습니다.
- [공통 디자인 시스템](DESIGN.md)은 현재 홈, 목차, 본문, 참고서와 실험실에 적용되는 기준입니다.
- 새 공개 사이트는 Cloudflare Pages의 vibecoding-lab 프로젝트입니다. [배포 절차](docs/ai-lab/implementation.md)를 따릅니다.
- D34에 따라 기존 배포 사이트를 사용하거나 해당 사이트로 자동 배포하지 않습니다.

[챕터 공동 리뷰와 보강](docs/ai-lab/chapter-reviews/README.md) · [새 기획 허브](docs/ai-company/README.md) · [8부 35장](docs/ai-lab/curriculum.md) · [구현 계획](docs/ai-lab/implementation.md) · [인수인계](docs/ai-company/06-handoff/README.md)

## 구버전 · Build LLM · 그림과 코드로 읽는 언어 모델

기존 6부 18장 로드맵의 33개 주제를 책처럼 읽습니다. 각 글에 그림, 이론, Python 예제와 출력, 용어 풀이, 실무 사례가 있습니다. 그림은 재생하거나 원하는 단계를 고를 수 있습니다. 브라우저에서 읽을 때 Python 설치는 필요하지 않습니다.

- `/#book`과 `/#book/start`에서 시작합니다. 목차 검색과 이전·다음 글로 이동합니다.
- 별도 실습은 `/#lab/start`와 기존 실습 링크에서 열립니다. 실습 상단의 본문 링크로 해당 주제의 글을 엽니다.
- `npm install` 후 `npm run dev`로 시작합니다. `BASE=http://127.0.0.1:5173 npm run test:book`으로 Python 3 출력과 Chromium 읽기 화면을 확인합니다. 실제 개발 서버 주소에 맞춰 BASE를 설정합니다.
- `npm run test:journey`는 선택 실습의 전체 경로, `npm run test:roadmap`은 개발 로드맵을 검사합니다.

[기획 허브](docs/ai-company/README.md) · [새 세션 인수인계](docs/ai-company/06-handoff/README.md)

## 구버전 · 하드웨어부터 이해하는 AI

전자 스위칭에서 시작해서, LLM이 프롬프트에 답하기까지의 여정을 층별로 쌓아 올려 이해하는 학습 사이트.

챕터는 세 단계로 구성되어 있습니다:

- **원리 · 17장** — 트랜지스터 → 논리 게이트 → CPU/GPU 병렬성 → 메모리 대역폭 → 행렬 곱 → 정밀도 → 뉴런 → 학습(역전파) → 트랜스포머 → 토크나이저 → 임베딩 → 어텐션 → MLP → 샘플링 → 통합 흐름 → 로컬 LLM 구축.
- **활용과 검증 · 8장** — 프롬프트 명세(C1) → 프롬프트 평가와 회귀(C2) → 컨텍스트 설계와 근거(C3) → 하네스 첫걸음 → 도구 호출과 실행 흐름(C4) → 에이전트 루프와 컨텍스트 관리(C4b) → 권한 경계와 승인(C5) → 프롬프트 인젝션 최종 미션(C6).

- **실전 설계 · 6장** — 환각과 사실 확인 → 한국어 RAG와 검색 평가 → 프롬프트·RAG·파인튜닝 선택 → 이미지·표·음성 이해 → 비용·지연·운영 설계 → 하네스 설계와 복구. 비전공자용 사례 실습과 개발자 심화를 분리하고, 공식 자료·선행 학습·확인 문제를 연결합니다. 마지막에는 한국어 팀 문서 도우미 설계 과제가 있습니다.

총 **31개 챕터** · 도입 지도(0-intro)를 제외한 **30장에 확인 문제**. 원리 파트는 하드웨어부터 다음 토큰이 어떻게 튀어나오는지까지, 활용 파트는 같은 모델을 실제 팀 문서 도우미로 배치할 때 필요한 프롬프트·평가·컨텍스트·도구·하네스(루프와 컨텍스트 관리)·정책·안전 계층을 다룹니다. 원리 파트의 심화 섹션에는 추론 토큰(로짓과 샘플링 장)과 이미지 입력(임베딩 장)처럼 최근 모델에서 기본이 된 구조를 기존 설명에 이어 붙여 두었습니다. 로컬 LLM 구축 장은 메모리·정밀도 장의 공식으로 "이 모델이 내 장치에 올라가는가"를 계산하는 실습과, 대표 실행 도구의 명령 예시를 담습니다(이 사이트가 모델을 내려받거나 실행하지는 않습니다). 활용 파트의 실습은 정적 사이트 안의 결정적 시뮬레이션으로 실제 API 키나 외부 송신 없이 재생됩니다(가짜 키 `DEMO_NOT_A_SECRET`, 수신처 `example.invalid`).

## 시작하기

```bash
npm install
npm run dev
```

`http://localhost:5173` 에 접속하세요.

## 조작 · 단축키

| 단축키 | 동작 |
|---|---|
| `⌘K` / `Ctrl+K` | 챕터 검색 팔레트 |
| `→` | 다음 챕터 |
| `←` | 이전 챕터 |
| `Esc` | 팔레트 닫기 |

모바일에서는 좌상단 햄버거 버튼으로 사이드바를 여닫을 수 있습니다.

긴 챕터에서는 본문 위쪽의 얇은 막대가 지금 읽는 섹션과 진행률을 보여 줍니다. 누르면 섹션 목록이 열리고, 항목을 누르면 그 위치로 이동합니다. 화면에 보이는 챕터 번호(사이드바 · 머리말 · 도입 장의 코스 지도)는 모두 챕터 레지스트리 순서에서 계산하므로, 파일 이름의 번호(예: `7b-`, `14b-`, `18b-`)와는 다를 수 있습니다.

## 스크립트

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 (Vite) |
| `npm run build` | 프로덕션 빌드 (dist/) |
| `npm run preview` | 빌드 결과 로컬 서빙 |
| `npm run lint` | oxlint 검사 |

## 기술 스택

- Vite + React 19 + TypeScript
- 별도 상태관리·CSS 프레임워크 없이 CSS 변수 기반 밝은 중성 테마
- 챕터는 `React.lazy`로 코드 분할, `Suspense`로 로딩
- 진행 상황은 `localStorage`에 저장
- 백엔드 없음 — 정적 호스팅으로 배포 가능
- 진행 상태 두 축: **방문(✓, 스크롤 완료)** 는 전체 챕터(31개) 대비, **이해(★, 확인 문제 통과)** 는 확인 문제가 있는 챕터(30개) 대비로 계산. 두 수치 모두 챕터 레지스트리에서 파생되며 하드코딩된 값이 없습니다.
- 각 챕터 메타(`chapters/index.ts`)에 `hasQuiz`, `keywords`가 있어 ⌘K 검색이 챕터 제목 뿐 아니라 본문 용어(예: `KV 캐시`, `RoPE`, `softmax`, `프롬프트 인젝션`, `멱등성`)로도 매칭됩니다. 사전(`src/glossary/data.ts`)에 등록된 용어는 팔레트와 사전 상세 페이지 양쪽에서 접근할 수 있습니다.

## 구버전 배포 기록 · 현재 사용하지 않음

`npm run build` 결과인 `dist/` 를 정적 호스팅에 올리면 됩니다.
`vite.config.ts` 에 `base` 옵션이 필요할 경우(예: GitHub Pages 서브 경로) 아래처럼:

```ts
export default defineConfig({
  plugins: [react()],
  base: '/ai-lab/', // 서브 경로 배포 시
})
```

## 구조

```
src/
  App.tsx                  # 레이아웃, 라우팅(hash), 단축키, 진행 추적
  main.tsx                 # 엔트리
  chapters/
    index.ts               # 챕터 레지스트리 (lazy) · 31장 세 단계
    0-intro.tsx ~ 14b-local-llm.tsx          # 원리 파트 (14b = 로컬 LLM 구축)
    15-prompt-spec.tsx ~ 20-prompt-injection.tsx # 활용과 검증 파트 (C1~C6, 18b-agent-loop = C4b)
  labs/local/              # 로컬 LLM 장의 크기 계산 실습 (engine.ts 순수 계산 · presets.ts 선택지 · LocalSizingLab.tsx)
  labs/applied/            # 활용 파트의 실습 · fixtures · engine · UI
    types.ts               # 공유 타입 (PromptSpec, ContextQuery, ToolScenario, LoopScenario, Policy, InjectionScenario 등)
    fixtures/              # Nimbus 팀 문서, 평가 사례, 도구 시나리오, 루프 시나리오, 정책, 인젝션 시나리오
    engine/                # 순수 함수 (평가 집계, 검색·예산·인용, 도구 러너, 루프·컨텍스트 러너, 정책 평가, 인젝션 점수)
    components/            # EvidenceCard, SourceBadge (사전 작성·실제 계산·시뮬레이션)
    PromptSpecLab.tsx ~ InjectionLab.tsx     # 챕터별 실습 컴포넌트
  components/
    AdvancedSection.tsx    # 심화 내용을 기본 접힘으로 분리하는 컴포넌트
    ChapterHeader.tsx      # 머리말 · 번호는 레지스트리 순서에서 계산
    SectionNav.tsx         # 긴 챕터의 현재 위치 막대 · 섹션 목록 (본문의 h3를 화면에서 수집)
    CommandPalette.tsx     # ⌘K 검색 팔레트 (챕터 제목 + keywords + glossary)
    ErrorBoundary.tsx      # 챕터 렌더 오류 격리
    LearningObjectives.tsx # 각 챕터 상단 목표 카드
    Quiz.tsx               # 짧은 확인 문제 · 보기 순서 섞기 · 오답 시 정답 대신 관련 설명 링크 · ★ 저장
    Term.tsx / ChapterTerms.tsx / LabShortcut.tsx
  glossary/
    data.ts                # 공용 용어 사전(기초 수학 · 신경망 · LLM · 활용·안전 · 하드웨어·성능) + 챕터별 맥락 오버라이드
  hooks/
    useProgress.ts         # visited + understood 두 축 localStorage 저장
  styles/
    global.css             # 컴포넌트 · 도표 · 반응형 · 인쇄
    refinement.css         # 공통 시각 체계 · 홈 · 학습 화면
tests/
  smoke.mjs                # Playwright 렌더/콘솔 에러/인터랙션 (31 챕터)
  properties.mjs           # 순수 함수/불변식 검증
  verify-scroll-progress.mjs · verify-understood.mjs · verify-visuals.mjs
  verify-refactor.mjs      # 확인 문제 분모 · 용어 검색 · 심화 접기 · 관련 설명 스크롤
  verify-home.mjs · verify-mobile-audit.mjs · verify-weight-lab.mjs
  verify-glossary.mjs · verify-glossary-data.mjs
  verify-applied-engine.mjs · verify-applied-context.mjs · verify-applied-tools.mjs · verify-applied-permissions.mjs · verify-applied-injection.mjs
  verify-applied-loop.mjs  # C4b 루프 엔진 순수 로직 (엔진·fixture를 그대로 불러옴, Node 22.18 이상)
  verify-applied-w1.mjs ~ verify-applied-w5.mjs   # 활용 파트 브라우저 회귀
  verify-applied-w3b.mjs   # C4b 에이전트 루프 실습 · 심화 섹션 브라우저 회귀
  verify-local-engine.mjs  # 14b 크기 계산 엔진 순수 로직 (엔진·선택지를 그대로 불러옴, Node 22.18 이상)
  verify-local-llm.mjs     # 14b 로컬 LLM 장 · 계산 실습 브라우저 회귀
  verify-improvements-2026-11.mjs  # 번호 일치 · 위치 막대 · 입력 이름 · 모바일 넘침 · 코스 지도 · 새 시각화 3종 회귀
```

## 접근성

- 사이드바·페이지 이동은 모두 `<button>` + `aria-current`
- 키보드 이동 지원 (`←/→`, `⌘K`, `Tab`, `Enter`)
- 포커스는 `:focus-visible`로 명확하게 표시
- `prefers-reduced-motion` 대응
- `@media print` 지원 (인쇄 시 사이드바·팔레트 숨김, 흰 배경)
- 실습의 입력(슬라이더·숫자 칸·선택 상자)에는 모두 접근성 이름이 있습니다. 기본 본문은 16px이며, 밝은 배경과 어두운 본문을 사용합니다. 도표와 보조 정보는 별도의 크기를 사용합니다
- 모바일에서 넓은 도식은 글자를 줄이지 않고 카드 안에서 좌우로 밀어 봅니다

## 라이선스

MIT — 자유롭게 학습·수정·재배포 가능. `LICENSE` 참고.

## 기여

오탈자, 잘못된 설명, 새 데모 아이디어 모두 환영합니다. 이슈나 PR로 알려주세요.

## 디자인 검증

`node tests/verify-redesign.mjs`는 320px·390px·768px·1440px에서 전체 챕터와 홈·사전의 가로 넘침, 실습 진입, 계산 결과 갱신과 키보드 조작을 확인합니다. 홈 미리보기와 가중치 실습은 `src/viz/weightEngine.ts`의 동일한 계산을 사용합니다. 학습 목표·용어는 기본으로 접혀 있으며, 사이드바는 현재 과정만 펼쳐집니다.

`node tests/verify-design-journey.mjs`는 재방문자의 이어서 학습 우선순위, 과정별 이해 기록, 실습 모드별 입력 제한, 확인 문제 피드백과 모바일 메뉴의 키보드 초점 관리를 검사합니다. 가중치 실습은 입력 모드에서 문맥만, 가중치 모드에서 고정한 문맥의 가중치만 바꿀 수 있습니다.

디자인 회귀를 한 번에 확인하려면 `npm run test:design`을 실행하세요. 자동 접근성 검사는 `npm run test:a11y`로 실행하며, 개발 서버가 실행 중이어야 합니다. `BASE`로 서버 주소를 바꿀 수 있습니다. 검사 보고서는 `tmp/design-audit/accessibility.json`에 저장합니다.

홈의 목적별 시작 안내는 입문·LLM 원리·업무 활용에 맞는 첫 세 장과 학습 결과를 안내합니다. 전체 추천 경로를 펼쳐볼 수 있고, 같은 탭에서 선택한 경로를 따라 장 끝의 다음 학습으로 이어집니다. 퀴즈에서 관련 설명을 읽은 뒤에는 원래 문제로 돌아갈 수 있고, `틀린 문제만 다시 풀기`는 맞힌 답을 유지합니다. `다시 풀기`는 전체 답을 초기화합니다. `node tests/verify-learning-recovery.mjs`로 추천 경로 이동, 설명과 문제 사이의 초점 이동, 오답 재시도, 통과 기록 저장을 검증합니다.

퀴즈의 선택 답과 채점 결과는 같은 탭에서 다른 장·사전을 방문하거나 새로고침해도 유지됩니다. 문항 내용이 바뀌면 이전 초안을 무시하며, 탭 종료 후 복원은 보장하지 않습니다. 장 끝에서는 통과 기록에 따라 확인 문제·학습 목표로 돌아갈 수 있습니다. 목차의 심화 항목은 선택하면 펼쳐지고, 실습·목차 이동은 키보드 초점도 함께 옮깁니다. 기록 초기화에는 확인 단계가 있으며 퀴즈 초안도 함께 지웁니다. 저장이 차단되면 저장 실패와 재시도를 안내합니다.

`node tests/verify-learning-continuity.mjs`는 학습 중단·복귀, 채점 상태 복원, 초점 이동, 초기화 취소·확정, 오래된 초안, 저장 차단을 검증합니다. 평가 근거와 남은 과제는 [교육 UX/UI 심화 점검](docs/reviews/2026-11-28-learning-ux-audit.md)에 정리했습니다.

현재 검수 기준은 첫 화면의 핵심 실습 노출, 재방문자의 이어서 학습, 과정별 실제 진행 기록, 네 가지 화면 크기의 배치, 실습 모드의 조작 일관성, 퀴즈 피드백, 키보드 탐색·스크롤, 검색·대화상자의 초점 관리, 텍스트 대비·제목 구조, 빌드·렌더 안정성입니다. 접근성 검사는 기본 화면뿐 아니라 펼친 심화 내용과 검색·용어·메뉴·채점 상태도 검사합니다. 자동 검사의 통과는 미적 평가나 WCAG 준수 인증을 뜻하지 않으며, 보고서의 `needsManualReview`는 별도로 검토해야 합니다.

## 학습 내용·가독성 종합 개선

학습·검증·시험 데이터의 구분, 일반화 판단 실습, 입력/검색 임베딩의 차이, 어텐션 해석과 KV 캐시의 조건, 샘플링 확률과 사실성, 배치 처리량과 개별 지연의 차이를 보완했습니다. 컨텍스트 실습은 인용의 연결 검사와 주장 검증을 구분하며, 평가 기준과 JSON 정답 예시의 불일치도 수정했습니다.

30개 장 끝에는 각각 자기설명 질문·확인 기준·복습 링크가 있습니다. 이 활동은 퀴즈 통과 기록과 별개입니다. 본문의 ‘본문 크게’는 읽기 크기를 변경하고 이 기기에 선택을 저장합니다. 저장이 차단돼도 현재 화면에서 사용할 수 있습니다.

- `npm run test:learning`: 전체 추천 경로·회상 데이터·학습 흐름·원리 실습 검증
- `npm run test:reading`: 큰 글자·키보드·설정 유지·저장 차단·320px 가독성 검증
- [서비스·학습·디자인 종합 검토](docs/reviews/2026-11-28-service-deep-review.md): 문제별 근거, 수정 내용, 디자인 기준, 검증 및 남은 과제

## 실전 설계 학습 자료

- 본문·문항·출처: `src/chapters/practical-content.ts`
- 공통 학습 화면: `src/chapters/21-practical.tsx`
- 실습과 가상 사례: `src/labs/practice/`
- `npm run test:practice`: 순위·검색 지표·비용·지연·단위 계산, 신규 5개 챕터의 퀴즈 저장과 실습 조작 검증

검색 순위와 문서 인식 오류 사례는 사전 작성한 교육용 데이터입니다. 검색 지표·RRF·비용·지연·단위 환산은 실제 계산하며, 실습에서 외부 모델을 호출하거나 파일을 업로드하지 않습니다. 공식 자료 확인일은 각 장에 표시합니다.

## 하네스 엔지니어링 학습

추천 순서: `#harness-basics` → `#tool-workflows` → `#agent-loop` → `#harness-permissions` → `#harness-engineering`.

- 입문: 사람·모델·하네스·도구를 공지 저장 사례로 구분하고 승인·저장·검증·중단을 직접 조작합니다.
- 설계: 중간 기록, 실제 결과, 멱등성, 재개와 완료 검증을 다룹니다. 응답 유실 뒤 기록을 사용할 때와 새 작업으로 처리할 때를 비교합니다.
- 시뮬레이션의 모델 문장은 사전 작성 예시이며, 외부 파일이나 서비스를 변경하지 않습니다. 복구 실습은 탭 메모리에서 별도 저장소를 모사하고 새로고침 시 초기화합니다.
- `npm run test:harness`: 승인·중단·결과 검증·복구 불변식, 8개 확인 문제 저장, 반응형과 상태별 접근성 검증.
