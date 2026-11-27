# AI Lab · 하드웨어부터 이해하는 AI

전자 스위칭에서 시작해서, LLM이 프롬프트에 답하기까지의 여정을 층별로 쌓아 올려 이해하는 학습 사이트.

챕터는 두 개 과정으로 구성되어 있습니다:

- **원리 · 17장** — 트랜지스터 → 논리 게이트 → CPU/GPU 병렬성 → 메모리 대역폭 → 행렬 곱 → 정밀도 → 뉴런 → 학습(역전파) → 트랜스포머 → 토크나이저 → 임베딩 → 어텐션 → MLP → 샘플링 → 통합 흐름 → 로컬 LLM 구축.
- **활용과 검증 · 7장** — 프롬프트 명세(C1) → 프롬프트 평가와 회귀(C2) → 컨텍스트 설계와 근거(C3) → 도구 호출과 실행 흐름(C4) → 에이전트 루프와 컨텍스트 관리(C4b) → 권한 경계와 승인(C5) → 프롬프트 인젝션 최종 미션(C6).

총 **24개 챕터** · 도입 지도(0-intro)를 제외한 **23장에 확인 문제**. 원리 파트는 하드웨어부터 다음 토큰이 어떻게 튀어나오는지까지, 활용 파트는 같은 모델을 실제 팀 문서 도우미로 배치할 때 필요한 프롬프트·평가·컨텍스트·도구·하네스(루프와 컨텍스트 관리)·정책·안전 계층을 다룹니다. 원리 파트의 심화 섹션에는 추론 토큰(로짓과 샘플링 장)과 이미지 입력(임베딩 장)처럼 최근 모델에서 기본이 된 구조를 기존 설명에 이어 붙여 두었습니다. 로컬 LLM 구축 장은 메모리·정밀도 장의 공식으로 "이 모델이 내 장치에 올라가는가"를 계산하는 실습과, 대표 실행 도구의 명령 예시를 담습니다(이 사이트가 모델을 내려받거나 실행하지는 않습니다). 활용 파트의 실습은 정적 사이트 안의 결정적 시뮬레이션으로 실제 API 키나 외부 송신 없이 재생됩니다(가짜 키 `DEMO_NOT_A_SECRET`, 수신처 `example.invalid`).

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
- 별도 상태관리·CSS 프레임워크 없이 CSS 변수 기반 dark theme
- 챕터는 `React.lazy`로 코드 분할, `Suspense`로 로딩
- 진행 상황은 `localStorage`에 저장
- 백엔드 없음 — 정적 호스팅으로 배포 가능
- 진행 상태 두 축: **방문(✓, 스크롤 완료)** 는 전체 챕터(24개) 대비, **이해(★, 확인 문제 통과)** 는 확인 문제가 있는 챕터(23개) 대비로 계산. 두 수치 모두 챕터 레지스트리에서 파생되며 하드코딩된 값이 없습니다.
- 각 챕터 메타(`chapters/index.ts`)에 `hasQuiz`, `keywords`가 있어 ⌘K 검색이 챕터 제목 뿐 아니라 본문 용어(예: `KV 캐시`, `RoPE`, `softmax`, `프롬프트 인젝션`, `멱등성`)로도 매칭됩니다. 사전(`src/glossary/data.ts`)에 등록된 용어는 팔레트와 사전 상세 페이지 양쪽에서 접근할 수 있습니다.

## 배포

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
    index.ts               # 챕터 레지스트리 (lazy) · 24장 두 개 과정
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
    Quiz.tsx               # 짧은 확인 문제 · 오답 시 관련 설명 링크 · ★ 저장
    Term.tsx / ChapterTerms.tsx / LabShortcut.tsx
  glossary/
    data.ts                # 공용 용어 사전 + 챕터별 맥락 오버라이드
  hooks/
    useProgress.ts         # visited + understood 두 축 localStorage 저장
  styles/
    global.css             # 다크 테마 · 반응형 · 인쇄
tests/
  smoke.mjs                # Playwright 렌더/콘솔 에러/인터랙션 (24 챕터)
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
- 실습의 입력(슬라이더·숫자 칸·선택 상자)에는 모두 접근성 이름이 있습니다. 본문 글자는 11px 이상이고, 보조 글자색은 검은 배경 대비 약 5.7:1입니다
- 모바일에서 넓은 도식은 글자를 줄이지 않고 카드 안에서 좌우로 밀어 봅니다

## 라이선스

MIT — 자유롭게 학습·수정·재배포 가능. `LICENSE` 참고.

## 기여

오탈자, 잘못된 설명, 새 데모 아이디어 모두 환영합니다. 이슈나 PR로 알려주세요.
