# 2026-09-13 UI 점검 · 개선 결과

원본 점검 보고서: [`2026-09-13-ui-audit.md`](./2026-09-13-ui-audit.md). 원본의 스크린샷·측정값은 그대로 두었고, 이 문서는 그 위에 실제로 수정한 항목·검증 결과·남은 제한을 기록한다.

## 요약

- P1 3건, P2 1건을 해결. P2 이후의 사용성·시각 제안(#6~#8)은 이번 사이클에서는 손대지 않았다.
- 22개 챕터를 360 / 390 / 768 / 1440 네 가지 폭에서 재측정: `main.scrollWidth <= main.clientWidth + 1` 모두 통과 (기존은 `cpu-gpu / embedding / transistor / tokenizer` 총 6건 실패).
- CommandPalette · 모바일 사이드바의 키보드 동선을 원본이 요구한 대로 재현하여 통과.
- `npm run lint`, `npm run build`, `npm run test:smoke`, `npm run test:props`, 기존 `tests/verify-*.mjs` 20개, 이번에 추가한 `tests/verify-ui-audit-2026-09-13.mjs` 모두 통과.

## 해결한 항목

### 1. P1 — 모바일 본문 가로 넘침 (원본 §1)

원본 재현 지표는 `main.scrollWidth` 기준 다음과 같았다.

| 화면 | 폭 | 이전 sw | 이후 sw |
|---|---:|---:|---:|
| CPU/GPU | 390 | 560 | 390 |
| CPU/GPU | 360 | 560 | 360 |
| 임베딩 | 390 | 579 | 390 |
| 임베딩 | 360 | 579 | 360 |
| 트랜지스터 | 360 | 373 | 360 |
| 토크나이저 | 360 | 384 | 360 |

원인은 서로 다르지만 공통점은 **자식의 min-content 가 부모 폭을 초과**한다는 것이었다. 다음처럼 나눠서 해결했다.

- **CPU/GPU 비교 카드**: `.kv` 그리드의 두 번째 트랙이 `1fr` (= `minmax(auto, 1fr)`) 이라 min-content 를 밑으로 못 내려가 카드 폭을 넓혔다.
  - `src/styles/global.css` `.kv` 에서 `grid-template-columns: 160px minmax(0, 1fr)` + `overflow-wrap: anywhere` 로 값 칸이 부모보다 좁아질 수 있게 했다. `@media (max-width: 720px)` 에서는 레이블 칸도 `minmax(96px, 42%)` 로 줄인다.
  - `.grid-2` 도 `minmax(0, 1fr) minmax(0, 1fr)` 로 바꿔 자식 카드가 항상 부모 안에 들어오게 했다.
- **CPU/GPU CoalescingDemo 128 셀 그리드**: `src/chapters/3-cpu-gpu.tsx` 에서 memory grid 를 새 `.hscroll-inner` 컨테이너로 감싸고 안쪽 `minWidth: 480` 을 부여했다. 이제 화면 밖으로 새지 않고 컴포넌트 내부에서만 좌우로 스크롤한다. 원본 §1 의 "가로 이동이 필요한 표·시각화는 내부에서만 이동" 기준을 만족한다.
- **임베딩 lookup 벡터**: `src/chapters/10-embedding.tsx` 에서 vector cell 그리드를 `.embed-vector` 클래스로 뽑고, `@media (max-width: 720px)` 에서 `repeat(4, minmax(0, 1fr))` 로 4×2 배치가 되게 했다. 원본이 제안한 두 가지 대안 중 4×2 안을 채택한다.
- **트랜지스터 크기 비교 행**: `src/chapters/1-transistor.tsx` 의 `210px 1fr 90px` 인라인 grid 를 `.scale-row` 클래스로 뽑고, 모바일에서는 라벨을 위 · 막대를 아래 · 수치를 오른쪽 위로 접는 grid-template-areas 를 적용해 360px 에도 담긴다.
- **토크나이저 특수 토큰**: `src/chapters/9-tokenizer.tsx` 의 특수 토큰 리스트가 긴 mono 문자열 (`<|start_header_id|>` 등) 을 감싸지 못했다. `.special-token-name` 에 `overflow-wrap: anywhere; word-break: break-all` 을 부여했다. 더 넓게는 `.mono` 유틸리티에도 `overflow-wrap: anywhere` 를 넣어 다른 곳의 긴 식별자도 안전하게 접히게 했다.

검증: `tmp/ui-review-fix/diagnose-all-widths.mjs` — 23개 라우트 × 4개 폭 = 92건 모두 `main.scrollWidth <= main.clientWidth + 1`. 상태 변경 후에도 (`tmp/ui-review-fix/diagnose-interact.mjs`) 재현되던 오버플로우가 사라졌다.

### 2. P1 — CommandPalette Tab / Enter 불일치 (원본 §2)

- 결과 버튼에 `onFocus={() => setIdx(i)}` 를 붙여 Tab 포커스가 시각적 활성 인덱스와 동기화된다.
- 전역 keydown 핸들러에서 `Enter` 를 눌렀을 때 `document.activeElement` 가 `.palette-item` 이면 `e.preventDefault()` 를 건너뛰어 브라우저 기본 버튼 activation 에 위임한다. 이 결과 Tab 으로 이동한 결과와 Enter 로 선택되는 결과가 항상 일치한다.
- IME 조합 (`onCompositionStart / End`) 중에는 Enter 를 여전히 무시한다. 새 회귀 테스트 (5) 로 커버.

**위치**: `src/components/CommandPalette.tsx`.

### 3. P1 — 닫힌 모바일 사이드바에 포커스가 새는 문제 (원본 §3)

- `src/App.tsx` 에 `matchMedia('(max-width: 960px)')` 를 구독하는 `isMobile` 상태를 추가하고, 사이드바 `<aside>` 에 `inert={isMobile && !sidebarOpen}` 과 `aria-hidden` 을 붙였다. 모바일 닫힘 상태에서는 사이드바가 tabbable 하지도 않고 스크린리더에서도 감춰진다 (`inert` 는 데스크톱에는 적용되지 않아 현재 데스크톱 UX 는 그대로 유지된다).
- 열림 상태에서는 첫 focusable(`.sidebar-home-btn`) 로 포커스를 이동. 닫히면 햄버거로 복원. 원본 §3 이 요구한 "열 때 메뉴 안으로 · 닫을 때 햄버거로" 를 만족한다.
- 열린 사이드바에서 Esc 를 누르면 사이드바가 닫히고 포커스가 햄버거로 돌아온다 (`onKey` 핸들러에 Esc 처리 추가).
- 햄버거 버튼의 `aria-label` 은 열림/닫힘 상태에 따라 바뀌고, `aria-expanded` 와 `aria-controls="app-sidebar"` 로 관계를 명시했다.

### 4. P2 — 검색 모달 포커스 트랩 · 복원 (원본 §4)

- CommandPalette 마운트 시 `openerRef.current = document.activeElement` 로 opener 를 기록하고, 언마운트 시 focus 가 팔레트 안이나 body 에 있으면 opener 로 복원한다. ⌘K 로 열었을 때도 같이 동작하도록 `App.tsx` 에서 opener 를 넣어 준다.
- 전역 keydown 의 `Tab` 처리를 추가해 팔레트 내부의 focusable 요소 안에서만 움직이는 트랩을 구현. Shift+Tab 이 배경으로 새어 나가지 않는다.

### 5. 남은 P2 이후 항목 — 이번엔 손대지 않았다

원본의 다음 항목은 이번 사이클 범위가 아니어서 그대로 남는다. 필요하면 이어서 별도 PR/사이클로 다루자.

- 원본 §5: 실습 입력 접근성 이름 61건.
- 원본 §6: 작은 보조 글씨 · 어두운 숫자 가독성.
- 원본 §7: 긴 챕터 안에서 현재 위치와 다음 행동 제시.
- 원본 §8: 모바일 검색 버튼 · 가로 스크롤 표식.

## 검증 결과

### 자동화 스크립트

| 명령 | 결과 |
|---|---|
| `npm run lint` (oxlint) | 통과 |
| `npm run build` (tsc + vite) | 통과 · 85 modules |
| `npm run test:props` | 13 / 13 |
| `npm run test:smoke` | 챕터 22 / 22, 인터랙션 4 / 4 |
| `tests/verify-applied-*.mjs` (7) | 전체 통과 |
| `tests/verify-{home,glossary,glossary-data,mobile-audit,refactor,scroll-progress,understood,visuals,weight-lab}.mjs` (9) | 전체 통과 |
| `tests/verify-ui-audit-2026-09-13.mjs` (신규) | 51 / 51 |

### 추가한 회귀 검사

`tests/verify-ui-audit-2026-09-13.mjs` — 원본 §1~§4 를 회귀 대상으로 코드화했다.

1. `main.scrollWidth <= main.clientWidth + 1` — 22개 챕터 × 360 · 390.
2. 팔레트 Tab 포커스와 Enter 선택 대상이 일치.
3. Esc 후 opener(.palette-open-btn) 로 포커스 복원.
4. 팔레트 Shift+Tab 이 배경으로 새어 나가지 않음.
5. IME `compositionstart` 중 Enter 는 결과를 activate 하지 않음.
6. 모바일 닫힘 사이드바에 포커스가 새지 않음 (inert 적용).
7. 모바일 Esc → 사이드바 닫힘 + 포커스 햄버거로 복원.

### 육안 확인

`tmp/ui-review-fix/after-*.png` 에 개선 후 스크린샷 12장 저장.

- 문제 재현 화면 4종 (`cpu-gpu`, `embedding`, `transistor`, `tokenizer`) × 390 · 1440.
- `after-palette-focused.png`: Tab 두 번 후 두 번째 결과 카드에 시각적 active 표시가 실제 포커스와 겹침.
- `after-mobile-sidebar-open.png` / `after-mobile-sidebar-esc.png`: 사이드바 열림 상태에서 첫 항목에 포커스, Esc 후 사이드바 닫힘 + 햄버거로 포커스 복원.
- `after-mobile-closed-tab.png`: 초기 렌더 직후 Tab 을 세 번 눌러 `.fn-btn` 에 포커스가 안착. (첫 스크린샷에 사이드바가 얼핏 보인 것은 waitForTimeout 부족으로 인한 레이스였고, `reshoot.png` 로 재확인.)

## 변경 파일

- `src/App.tsx` — matchMedia 구독, 사이드바 inert / aria-hidden / 열림 시 포커스 이동 / Esc 닫기 / opener 저장.
- `src/components/CommandPalette.tsx` — 포커스 트랩, opener 저장 & 복원, `Enter` 위임, 결과 버튼 `onFocus` 로 idx 동기화.
- `src/chapters/1-transistor.tsx` — 크기 비교 행에 `.scale-row` 클래스 사용.
- `src/chapters/3-cpu-gpu.tsx` — CoalescingDemo 128 셀 grid 를 `.hscroll-inner` 로 감쌈 + 좌우 이동 안내 문구.
- `src/chapters/9-tokenizer.tsx` — 특수 토큰 목록을 `.special-tokens / .special-token-*` 클래스로 분리.
- `src/chapters/10-embedding.tsx` — lookup 벡터를 `.embed-vector / .embed-vector-cell` 클래스로 분리.
- `src/styles/global.css` — `.kv`, `.grid-2`, `.mono` 를 보수적으로 완화 + 새 클래스 `.hscroll-inner`, `.scale-row(-name/-value)`, `.embed-vector(-cell)`, `.special-tokens / -chip / -name / -note`.
- `tests/verify-ui-audit-2026-09-13.mjs` (신규) — 회귀 검사 7종.
- `docs/reviews/2026-09-13-ui-audit-followup.md` (이 문서, 신규).

원본 `docs/reviews/2026-09-13-ui-audit.md` 는 변경하지 않았다. `tmp/ui-review-20260913/` 도 그대로다.

## 알려진 제한

- 검증은 Chromium/Playwright 뷰포트 기준. 실제 iOS Safari, Android Chrome, 스크린리더 음성 출력은 재확인하지 않았다. 원본이 언급한 브라우저·기기 커버리지 한계는 남아 있다.
- 원본 §5 (접근성 이름), §6~§8 (가독성 · 챕터 내 탐색 · 모바일 발견성) 은 이번 사이클에서 손대지 않아 그대로 남는다.
- `.mono { overflow-wrap: anywhere }` 는 안전한 방향이지만, mono 안에 아주 짧은 식별자가 여러 개 있는 경우 폰트 경계에서 살짝 줄바꿈이 생길 수 있다. 실측한 22개 챕터의 기존 mono 사용처에서는 시각적 회귀가 관찰되지 않았다.
- 이번 커밋에서 새로 만든 `tmp/ui-review-fix/` 산출물은 `.gitignore` 로 무시되는 임시 폴더다 (`tmp/` 는 Git 추적 대상 아님).
