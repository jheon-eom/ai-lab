# AI Lab · 하드웨어부터 이해하는 AI

전자 스위칭에서 시작해서, LLM이 프롬프트에 답하기까지의 여정을 층별로 쌓아 올려 이해하는 학습 사이트.

트랜지스터 → 논리 게이트 → GPU 병렬성 → 메모리 대역폭 → 행렬 곱 → 정밀도 → 뉴런 → 학습(역전파) → 트랜스포머 → 토크나이저 → 임베딩 → 어텐션 → MLP → 샘플링 → 통합 흐름, 총 16개 챕터로 구성. 각 챕터에 직접 조작 가능한 인터랙티브 데모가 있고, 도입 지도(0-intro)를 제외한 모든 챕터에 <b>학습 목표</b>와 <b>확인 문제</b>가 있습니다. 심화 개념(KV 캐시, Roofline, MMA/WGMMA, 텐서 shape 추적 등)은 접힘식 <b>심화 섹션</b>으로 분리되어 있어 기본 개념부터 순서대로 배울 수 있습니다.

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
- 진행 상태 두 축: **방문(✓, 스크롤 완료)** 는 전체 챕터(16개) 대비, **이해(★, 확인 문제 통과)** 는 확인 문제가 있는 챕터(15개) 대비로 계산
- 각 챕터 메타(`chapters/index.ts`)에 `hasQuiz`, `keywords`, `glossary`가 있어 ⌘K 검색이 챕터 제목 뿐 아니라 본문 용어(예: `KV 캐시`, `RoPE`, `softmax`)로도 매칭됨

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
    index.ts               # 챕터 레지스트리 (lazy)
    0-intro.tsx ~ 14-full-pipeline.tsx
    7b-training.tsx        # 신규: 학습·역전파·손실
  components/
    AdvancedSection.tsx    # 심화 내용을 기본 접힘으로 분리하는 컴포넌트
    ChapterHeader.tsx
    CommandPalette.tsx     # ⌘K 검색 팔레트 (챕터 제목 + keywords + glossary)
    ErrorBoundary.tsx      # 챕터 렌더 오류 격리
    LearningObjectives.tsx # 각 챕터 상단 목표 카드
    Quiz.tsx               # 짧은 확인 문제 · 오답 시 관련 설명 링크 · ★ 저장
  hooks/
    useProgress.ts         # visited + understood 두 축 localStorage 저장
  styles/
    global.css             # 다크 테마 · 반응형 · 인쇄
tests/
  smoke.mjs                # Playwright 렌더/콘솔 에러/인터랙션
  verify-scroll-progress.mjs
  verify-understood.mjs
  verify-refactor.mjs      # 확인 문제 분모 · 용어 검색 · 심화 접기 · 관련 설명 스크롤
  properties.mjs           # 순수 함수/불변식 검증
```

## 접근성

- 사이드바·페이지 이동은 모두 `<button>` + `aria-current`
- 키보드 이동 지원 (`←/→`, `⌘K`, `Tab`, `Enter`)
- 포커스는 `:focus-visible`로 명확하게 표시
- `prefers-reduced-motion` 대응
- `@media print` 지원 (인쇄 시 사이드바·팔레트 숨김, 흰 배경)

## 라이선스

MIT — 자유롭게 학습·수정·재배포 가능. `LICENSE` 참고.

## 기여

오탈자, 잘못된 설명, 새 데모 아이디어 모두 환영합니다. 이슈나 PR로 알려주세요.
