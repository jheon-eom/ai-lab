# 새 과정 검증 기록

[문서 모음](README.md) · [인수인계](../ai-company/06-handoff/README.md)

D33 이전의 [구버전 리뷰](../ai-company/07-reviews/README.md)는 새 과정 진도에 포함하지 않는다.

| 날짜 | 대상 | 자체 검증 | 사용자 리뷰 | 남은 작업 |
|---|---|---|---|---|
| 2026-12-31 | D33 문서 | 내부 링크, 8부 32장 순서, 23장 산술, 구버전 원문 보존 확인 | 기획 방향 승인. 작성 문서와 새 화면 리뷰는 미진행 | 새 앱 구현과 화면 검증 |

D43부터 이 문서에는 자체 검증과 회귀 검사 결과를 남긴다. [공동 리뷰 진행표](chapter-reviews/README.md)와 장별 기록에서 실제 사용자 의견, 합의와 적용 결과를 관리한다. 아래 기록의 리뷰 상태는 작성 당시 기준이다.

## D34 · 신규 메인과 전체 목차 · 자체 검증

- 대상은 src/course, src/Root.tsx, index.html, tests/course.mjs와 tests/book.mjs다. 로컬 서버 127.0.0.1 포트 5186을 사용했다.
- npm run build, npm run lint 통과. npm run test:course에서 Chromium 1320·800·375·320px의 가로 넘침, 부 선택, 검색과 빈 결과, 미리보기, 키보드 닫기와 초점 복귀, 구버전 로컬 경로 왕복을 확인했다.
- 1320px에서 명세와 32장 제목·순서를 대조했다. 1320·320px에서 axe 접근성 검사를 실행했다. 320px은 저장 차단 상태, 나머지는 새로고침 뒤 최근 장 복원을 확인했다.
- BASE=http://127.0.0.1:5186 npm run test:book으로 로컬 #book 33개 글과 기존 실습 이동을 320·1280px에서 확인했다.
- 사용자 화면 리뷰 미진행. 새 과정 본문, 참고서와 실험은 다음 범위다. 기존 배포 사이트는 사용하지 않았다.

## D37 · 디자인 문서 자체 검증

로컬 1320×900과 375×812 화면을 확인하고 Chromium 계산 스타일과 CSS를 대조했다. DESIGN.md의 YAML과 구성 요소 참조를 검사했다. .impeccable/design.json의 예시 7개를 개별 Shadow DOM에 렌더링해 320px 폭에서 넘침이 없는지 확인하고 문서 지문을 기록했다. 사용자 확인 범위는 ‘AI 연구실’과 친근하고 명료한 설명 방식이다. 문서 전체 리뷰는 미진행이다.

## 23장 서브 에이전트 · 정식 본문 자체 검증

- src/course의 본문·참고서·실험실과 src/Root.tsx 경로, 미리보기 진입을 연결했다. 로컬 Vite 5186에서 npm run build, npm run lint, npm run test:course, npm run test:delegation 통과.
- tests/delegation.mjs에서 1320·960·375·320px의 본문, 그림 단계, 요청 ID 제거·복원, 코드 선택, 브라우저 뒤로 가기와 명시적 복귀, 초점·스크롤, 조건 유지, 새로고침, 저장 차단 및 초기화를 확인했다. 1320·320px에서 세 화면에 axe 검사를 실행했다.
- 직접 조사 82,000토큰과 위임 124,000토큰, 병렬 75초와 순차 180초, 버튼 수정의 점유량 미상 처리를 확인했다. 수치는 교육용 가정이며 모델 성능 측정 결과가 아니다.
- 390·1440px 첫 화면에서 제목과 그림의 분배 단계 조작을 확인했다. 사용자 본문 리뷰는 미진행이다.
- 빌드 결과물을 로컬 미리보기로 실행해 375px에서 세 경로 직접 진입과 새로고침, 기본 지표 여섯 값을 대조했다.

## D38 · 8부 35장 확장 자체 검증

- src/course/catalog.ts, index.html, tests/course.mjs와 현행 문서를 갱신했다. 이전 검증 기록은 당시 장 수를 유지한다.
- npm run build, npm run lint, npm run test:course, npm run test:delegation 통과. 로컬 5186에서 35장 제목·번호 순서, 부별 4·4·4·4·4·6·5·4장 구성, 새 세 장 검색과 미리보기, 최근 장 복원, 하네스 추천 질문과 기존 23장 이동을 확인했다.
- 기존 32개 장의 ID와 순서를 보존했다. 명세와 앱 목차 일치 및 변경 문서의 로컬 링크를 검사했다. 세 장 추가 방향은 사용자 승인, 상세 집필안과 미리보기의 사용자 리뷰는 미진행이다.

## D39 · 공통 디자인 시스템 자체 검증

- src/main.tsx에서 구버전 전역 CSS를 제거하고 src/Legacy.tsx, src/legacy.css에 분리했다. src/course의 공통 스타일, 메뉴·검색, 선택·패널, 본문 위치와 학습 화면을 변경했다. DESIGN.md를 전면 갱신하고 .impeccable/design.json을 동기화했다.
- npm run build, npm run lint, npm run test:course, npm run test:delegation, npm run test:course-system 및 로컬 BASE를 지정한 npm run test:book 통과. 테스트 대상은 로컬 Chromium이다. 실제 휴대폰과 보조공학 기기에서의 사용자 검증은 미진행이다.
- 새 공통 검사는 Vite 개발 서버와 빌드 미리보기에서 1440·820·375·320px로 수행했다. 터치 입력, / 검색과 Esc, 미리보기와 공개 문단 이동, 목차·새로고침을 통한 문단 복귀, 저장 차단, 구버전 왕복 후 패널 반경을 확인했다. 375px 검색창에서 axe 검사도 통과했다.
- Impeccable 디자인 규격 검사에서 src/course 대상 권고 0건. 정렬 도구는 로고 글자의 시작점을 기준으로 38px 차이를 보고했으나 기호 28px와 간격 10px에 해당한다. 320~1440px 10개 너비에서 실제 로고 기호와 제목의 왼쪽 좌표가 같았다. 별도 시각 점검과 구분한다.
- 디자인 문서 링크·토큰 참조와 Impeccable 예시 10개를 검사했다. 320px 폭의 독립 Shadow DOM에서 예시가 가로로 넘치지 않았다. 사용자 화면 리뷰는 미진행이다.

## D40 · 홈 문구 자체 검증

320~1440px 7개 너비에서 두 줄 제목, 두 번째 줄 강조색, 설명 문구와 가로 넘침 여부를 검증했다. 빌드와 린트 통과. 사용자는 문구를 확정했고 적용 화면 리뷰는 미진행이다.

## D41 · 전체 과정 자체 검증

- 기존 23장을 유지하고 나머지 34개 장의 정식 본문을 1부부터 8부까지 연결했다. 각 장의 사례와 실행 기록은 교육용이다. 실제 모델 성능, 사용 요금 또는 학습 효과를 측정하지 않았다.
- 로컬 Chromium에서 npm run test:chapters로 1320px·320px 본문, 장 순서, 그림과 코드의 값, 참고서와 실험실, 조건 변경과 복귀를 대조했다. 23장의 독립된 동작은 npm run test:delegation으로 검증했다.
- npm run test:sequence로 375px에서 홈의 첫 장 링크부터 35장까지 이동했다. 11개 계산기의 양 끝과 초기화, 최종 Markdown 파일 내용, 최근 장 복원을 확인했다. 로컬 빌드 미리보기에서도 이 경로를 확인했다.
- npm run build, npm run lint, npm run test:course, npm run test:course-system 통과. 키보드·터치와 axe는 대표 화면에서 확인했다. 전체 장에 대한 실제 단말·화면 낭독기 검사는 수행하지 않았다.
- 사용자 리뷰는 미진행이다. 아래 결과는 구현 자체 검증이다.

| 장 | 본문 원고 | 확인한 동작 |
|---|---|---|
| [01](http://127.0.0.1:5186/#course/chapter/request/start) | [Claude에게 요청하면 무슨 일이 일어날까?](../../src/course/lessons/part1.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [02](http://127.0.0.1:5186/#course/chapter/sampling/start) | [같은 질문에 왜 답이 달라질까?](../../src/course/lessons/part1.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [03](http://127.0.0.1:5186/#course/chapter/attention/start) | [LLM은 문맥을 어떻게 이해할까?](../../src/course/lessons/part1.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [04](http://127.0.0.1:5186/#course/chapter/grounding/start) | [왜 그럴듯한 거짓말을 할까?](../../src/course/lessons/part1.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [05](http://127.0.0.1:5186/#course/chapter/prompt/start) | [좋은 프롬프트는 무엇을 담을까?](../../src/course/lessons/part2.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [06](http://127.0.0.1:5186/#course/chapter/examples/start) | [예시를 주면 언제 좋아질까?](../../src/course/lessons/part2.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [07](http://127.0.0.1:5186/#course/chapter/constraints/start) | [어디까지 자세히 설명할까?](../../src/course/lessons/part2.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [08](http://127.0.0.1:5186/#course/chapter/planning/start) | [복잡한 업무를 어떻게 요청할까?](../../src/course/lessons/part2.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [09](http://127.0.0.1:5186/#course/chapter/window/start) | [컨텍스트에는 무엇이 들어갈까?](../../src/course/lessons/part3.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [10](http://127.0.0.1:5186/#course/chapter/interference/start) | [대화가 길어지면 왜 놓칠까?](../../src/course/lessons/part3.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [11](http://127.0.0.1:5186/#course/chapter/compact/start) | [Compact와 Clear는 언제 쓸까?](../../src/course/lessons/part3.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [12](http://127.0.0.1:5186/#course/chapter/memory/start) | [AI에게 무엇을 기억시킬까?](../../src/course/lessons/part3.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [13](http://127.0.0.1:5186/#course/chapter/tokens/start) | [토큰은 어디에서 소비될까?](../../src/course/lessons/part4.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [14](http://127.0.0.1:5186/#course/chapter/cache/start) | [KV Cache와 Prompt Caching은 어떻게 다를까?](../../src/course/lessons/part4.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [15](http://127.0.0.1:5186/#course/chapter/prefix/start) | [캐시는 왜 깨질까?](../../src/course/lessons/part4.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [16](http://127.0.0.1:5186/#course/chapter/code-mode/start) | [Code Mode는 언제 유리할까?](../../src/course/lessons/part4.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [17](http://127.0.0.1:5186/#course/chapter/models/start) | [모델마다 왜 능력이 다를까?](../../src/course/lessons/part5.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [18](http://127.0.0.1:5186/#course/chapter/training/start) | [모델은 어떻게 지시를 따르게 될까?](../../src/course/lessons/part5.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [19](http://127.0.0.1:5186/#course/chapter/effort/start) | [Effort를 높이면 항상 좋아질까?](../../src/course/lessons/part5.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [20](http://127.0.0.1:5186/#course/chapter/routing/start) | [업무별로 어떤 모델을 선택할까?](../../src/course/lessons/part5.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [21](http://127.0.0.1:5186/#course/chapter/agent/start) | [에이전트는 어떻게 일할까?](../../src/course/lessons/part6.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [22](http://127.0.0.1:5186/#course/chapter/tools/start) | [도구를 많이 연결하면 좋을까?](../../src/course/lessons/part6.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [23](http://127.0.0.1:5186/#course/chapter/delegation/start) | [서브 에이전트는 언제 효율적일까?](../../src/course/Delegation.tsx) | 전용 네 단계 조사·ID·타임라인 통과 |
| [24](http://127.0.0.1:5186/#course/chapter/parallel/start) | [여러 에이전트가 어떻게 협업할까?](../../src/course/lessons/part6.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [25](http://127.0.0.1:5186/#course/chapter/skills/start) | [스킬은 언제, 어떻게 불러올까?](../../src/course/lessons/part6.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [26](http://127.0.0.1:5186/#course/chapter/mcp/start) | [MCP로 외부 도구를 어떻게 호출할까?](../../src/course/lessons/part6.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [27](http://127.0.0.1:5186/#course/chapter/loop/start) | [언제 반복 실행을 맡길까?](../../src/course/lessons/part7.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [28](http://127.0.0.1:5186/#course/chapter/feedback/start) | [AI가 스스로 검증할 수 있을까?](../../src/course/lessons/part7.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [29](http://127.0.0.1:5186/#course/chapter/guardrails/start) | [어떤 통제를 어디에 둘까?](../../src/course/lessons/part7.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [30](http://127.0.0.1:5186/#course/chapter/harness/start) | [하네스는 얼마나 두꺼워야 할까?](../../src/course/lessons/part7.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [31](http://127.0.0.1:5186/#course/chapter/agent-environment/start) | [에이전트 작업 환경에 어떤 기술을 조합할까?](../../src/course/lessons/part7.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [32](http://127.0.0.1:5186/#course/chapter/analysis/start) | [대규모 코드베이스 분석](../../src/course/lessons/part8.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [33](http://127.0.0.1:5186/#course/chapter/feature/start) | [신규 기능 개발](../../src/course/lessons/part8.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [34](http://127.0.0.1:5186/#course/chapter/automation/start) | [반복 업무 자동화](../../src/course/lessons/part8.ts) | 그림·코드·참고서·실험·복귀 통과 |
| [35](http://127.0.0.1:5186/#course/chapter/workflow/start) | [개인 AI 개발 환경 구축](../../src/course/lessons/part8.ts) | 그림·코드·참고서·실험·복귀 통과 |

## D42 · Vibe Coding Lab 신규 공개 검증

- npm run build:pages와 npm run lint를 통과했다. 새 프로젝트 vibecoding-lab의 프로덕션 배포 10932ae9에 코드 커밋 45e4bfc의 공개 빌드를 올렸다. 이전 사이트와 Git 자동 배포는 사용하지 않았다.
- 초기 전파 중 대표 주소에서 522가 발생했으나 재검사에서 대표 주소와 배포별 주소 모두 Chromium으로 HTTP 200을 확인했다. 공개된 정적 파일 11개의 내용을 로컬 공개 빌드와 대조해 일치를 확인했다.
- 공개 홈의 브랜드, 35개 장 목차, 1장 시작, 23장, 컨텍스트 참고서, 26장 실험실, 35장 양식을 확인했다. Chromium에서 320~1440px까지 8개 너비로 로고 줄바꿈과 가로 넘침을 검사했다. 실제 단말 사용자 리뷰는 미진행이다.

## 2027-01-01 · 01장 내부 원리 보강

로컬에서 npx tsc -b, npm run test:chapters, npm run test:course-system, npm run test:sequence 통과. 375px에서 보이는 본문과 참고서의 토크나이저·tool_use·tool_result 문단 및 토크나이저 검색 결과(01장 내부 원리)를 확인했다. 공개 배포와 사용자 재확인은 미진행.

## 2027-01-01 · 01장 세 단계 시각화

320px와 1280px 캡처에서 토큰 배열과 그래프, JSON을 점검했다. 공통 강조색에 가려졌던 선택 토큰의 대비를 수정했다. tests/chapters.mjs에 키보드로 위치 변경, 확률 합계, JSON 파싱과 호출 ID 대응 검사를 추가했다. tsc -b, test:chapters, test:course-system, test:sequence 통과. 수치는 교육용 가정이다.

## 2027-01-01 · 01장 개발자와 Claude의 대화

로컬 320px·1320px에서 본문과 실험실의 도입 다섯 문단 순서와 가로 넘침 없음을 확인했다. tsc -b, test:chapters, test:course-system, test:sequence 통과. 사용자 재확인 전이다.

## 2027-01-01 · 01장 채팅 말풍선

320px·1280px 로컬 본문과 실험실에서 세 발화의 순서, 질문 들여쓰기, 가로 넘침 없음을 검사했다. 첫 질문 문구로 01장 문제 발견이 검색된다. tsc -b, test:chapters, test:course-system, test:sequence 통과. 사용자 재확인 전이다.

## 2027-01-01 · 01장 검색 결과와 코드 첨부 비교

320px·1280px 로컬 2절에서 첨부 코드와 비교표가 잘리지 않고 표시되는지 캡처로 확인했다. “질문은 더 길어졌는데” 검색 시 01장 2절로 연결된다. tsc -b, test:chapters, test:course-system, test:sequence 통과. 사용자 재확인 전이다.

## 2027-01-01 · 01장 후속 문단 들여쓰기

320px와 1280px에서 본문 16곳, 참고서 8곳, 실험실 4곳에 각각 16px와 18px 들여쓰기가 적용되며 가로 넘침이 없음을 확인했다. tsc -b, test:chapters, test:course-system, test:sequence 통과. 사용자 재확인 전이다.

## 2027-01-01 · 01장 줄바꿈 정정

320px와 1280px의 본문·참고서·실험실에서 후속 줄의 왼쪽 좌표와 줄 높이가 본문과 일치함을 확인했다. tsc -b, test:chapters, test:course-system, test:sequence 통과.

## 2027-01-01 · 01장 후반부

로컬 320px·1280px에서 비교표, 실험 전환과 초기화, 정산 사례와 ‘저장 건수’ 검색 결과를 확인했다. tests/chapters.mjs에 기본값의 960토큰 차이, 질문만 선택했을 때의 근거 부족, 정산 구간 해설 검사를 추가했다. npx tsc -b, test:chapters, test:course-system, test:sequence 통과. 토큰과 시간은 교육용 가정이며 사용자 재확인 전이다.

## 2027-01-01 · 배포 980f72e9

4775333에서 npm run build:pages와 로컬 미리보기 확인 후 dist/pages 12개 파일을 직접 배포했다. 대표 주소에서 빌드 진입 파일 일치, 홈, 파비콘, 목차, 01장 960토큰 해설, 참고서, 실험실, 35장 제목을 확인했다.

## 2027-01-01 · 02~35장 D44 사전 보강

- npx tsc -b, npm run test:chapters, test:sequence, test:course-system, test:delegation, test:course 통과. 320px·1320px에서 34장의 화자 순서와 공통 33장의 질문 제목, 비교표 행 수, 코드별 중간값을 확인했다. 23장은 전용 테스트로 그림과 실험, 복귀를 확인했다.
- 09장 추가 결과 예산은 10,000 − 3,000 − 2,000 = 5,000토큰이다. 결과가 6,500이면 1,500토큰 초과, 0이면 5,000토큰 여유임을 자동 검사에 추가했다.
- 02장과 25장 모바일 비교표, 02장 그래프와 23장 말풍선을 확인했다. 02장 온도 0.1에서 인증 98.3%, 화면 1.7%로 변경됐다. 새 문구 “첫 실패가 일어난 시점”이 02장 가설 설정으로 검색된다.
- 장별 수치와 대화는 교육용 예시다. 사용자 공동 리뷰와 배포는 진행하지 않았다.
