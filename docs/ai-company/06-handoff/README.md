# 새 세션 인수인계 · D44

**8부 35장 전체 본문과 장별 참고서·실험실 구현 완료. 자체 검증과 사용자 리뷰는 구분한다.** [결정 기록](../02-decisions/README.md)과 [새 과정 명세](../../ai-lab/README.md)를 먼저 읽는다.

## 2027-01-01 · D44로 02~35장 사전 보강

[로컬 목차](http://127.0.0.1:5186/#course/catalog)에서 확인한다. 공통 33장에는 개발자와 Claude의 두 차례 대화, 원리로 넘어가는 질문, 단계별 중간값과 가상 비교표, 새 업무 사례를 반영했다. 23장은 전용 구현에서 대화를 보강했다. 09장 입력 예산 산술도 수정했다. [진행표](../../ai-lab/chapter-reviews/README.md)와 장별 기록에 반영했으며 공동 리뷰는 여전히 01장 재확인 대기다. 02~35장 변경은 로컬 전용이고 아래 공개 배포에는 포함되지 않는다.

## 2027-01-01 · 공개 배포 980f72e9

[GitHub 태그 4775333](https://github.com/jheon-eom/ai-lab/tree/vibecoding-lab-4775333)를 푸시하고 새 과정 dist/pages를 vibecoding-lab에 직접 배포했다. 원격 main은 f0cc4f4로 유지했다. 대표 주소의 홈, 파비콘, 목차, [01장 4절](https://vibecoding-lab.pages.dev/#course/chapter/request/4), 참고서, 실험실, 35장을 확인했다. 01장 사용자 재확인 대기.

[01장](../../ai-lab/chapter-reviews/01-request.md) 실행 그림 뒤에 검색 결과와 호출 수 질문을 넣고 코드 첨부 예시와 비교표를 3절 원리에 연결했다. 다음 내용을 배울 이유를 먼저 제시하는 원칙을 D44 리뷰 스타일에 추가했다. 이어 01장 본문과 참고서·실험실에서 후속 행동과 질문을 사용자 정정에 따라 들여쓰기 없이 줄만 바꾸고 D44 스타일에 기록했다. 이후 980f72e9로 공개했다.

01장 후반부는 [공개 4절](https://vibecoding-lab.pages.dev/#course/chapter/request/4)에서 이어 본다. 960토큰 차이 해설, 검색을 기준으로 한 실험, 요청 ID 추적과 정산 지연 사례를 추가했다. 01장 공동 리뷰는 재확인 대기 상태다.

## D44 · 사용자 리뷰 스타일

“내 리뷰 스타일대로 개선해줘.” 요청은 [스타일 기준](../../ai-lab/chapter-reviews/style.md)을 읽고 현재 장에 적용한다. 01장 도입부와 시각화는 사용자 재확인 대기 중이다.

## 2027-01-01 · [01장 공동 리뷰](../../ai-lab/chapter-reviews/README.md) 시작

01장 3절과 참고서에 토큰 변환 예시, 검색어 확률 그래프, 요청·결과 JSON을 추가하고 로컬 검증했다. 이후 01장 본문과 실험실 도입에 결제팀 개발자가 Claude에 두 차례 질문하는 장면을 추가하고, 설명과 대화를 분리해 화자별 말풍선으로 표시했다. 미배포 상태로 사용자 재확인을 기다린다.

## D43 · 다음 챕터 리뷰하자

[공동 리뷰 진행표](../../ai-lab/chapter-reviews/README.md)의 ‘다음 세션에서 이어갈 지점’과 해당 장 기록을 먼저 확인한다. 진행표가 현재 진도의 기준이다. 2026-12-31에 35장 기록과 회차 양식을 준비했으며, 최초 대상은 [01장](../../ai-lab/chapter-reviews/01-request.md)이다. 이 작업에서 공동 리뷰나 앱 변경은 진행하지 않았다.

## D43 이후 · 공개 배포 4a8bcf05

- 사용자 요청으로 공동 리뷰 문서까지 포함한 커밋 6cf7d52를 [GitHub 태그](https://github.com/jheon-eom/ai-lab/tree/vibecoding-lab-6cf7d52)로 먼저 푸시했다. D34에 따라 원격 main은 f0cc4f4로 유지했다.
- vibecoding-lab 프로젝트에 같은 커밋으로 직접 배포했다. 정적 파일 11개는 이전과 동일했다. 대표 주소의 응답과 목차·본문·참고서·실험실을 확인했다. 공동 리뷰는 시작하지 않았다.

## D42 · Vibe Coding Lab 공개

- [공식 사이트](https://vibecoding-lab.pages.dev/)는 기존 대상과 별개인 Cloudflare Pages 프로젝트 vibecoding-lab이다. 공개 코드 45e4bfc, 첫 배포 10932ae9. Git 자동 배포와 연결하지 않았다.
- src/course/brand.ts, index.html, public/favicon.svg에 새 브랜드를 적용했다. 학습 기록 호환성을 위해 내부 저장 키는 유지한다. 주소가 바뀌면 브라우저 저장소가 분리돼 기존 읽기 기록이 자동으로 옮겨지지 않는다.
- [공개 빌드 절차](../../ai-lab/implementation.md)를 확인한다. 구버전 화면은 로컬 개발용으로 유지하고 공개 빌드에 포함하지 않는다.

## 배포 금지 대상

사용자 지시로 기존 배포 사이트는 앞으로 절대 사용하지 않는다. 접속, 링크 안내, 검증, 배포를 모두 중단한다. 기존 자동 배포 연결이 남아 있는 동안 main에 푸시하지 않는다. 로컬에서만 커밋한다. 기존 사이트를 삭제하거나 외부 설정을 변경하지 않았다.

## D41 · 35장 전체 읽기

- [1장 시작](http://127.0.0.1:5186/#course/chapter/request/start) → [35장 운영 문서](http://127.0.0.1:5186/#course/chapter/workflow/6). 홈의 시작 링크와 장별 이전·다음은 /start로 맨 위에서 연다. 장 ID로 끝나는 주소는 저장한 문단을 복원한다. /1~6은 각 단계로 바로 간다.
- src/course/lessons 아래 부별 원고, types.ts, sources.ts를 확인한다. Reader.tsx가 34개 장의 본문과 원리 참고서, 비교 실험을 제공하고 calculations.ts에서 11개 장의 추가 계산식을 관리한다. ChapterLinks.tsx가 기존 23장까지 연결한다. 23장은 기존 Delegation.tsx와 context 참고서 주소를 유지한다.
- navigation.ts에서 문단과 자료를 검색한다. readingPosition.ts는 장 ID별 위치와 최근 장을 저장한다. 새 장의 그림과 실험은 ai-lab.course.v1.lesson. 뒤에 ID를 붙인 세션 키를 쓴다. 35장의 편집한 운영 문서는 자동 저장되지 않는다. 이동 전 Markdown 다운로드가 필요하다.
- npm run test:chapters, npm run test:sequence, npm run test:course, npm run test:course-system, npm run test:delegation으로 확인한다. [검증 기록](../../ai-lab/reviews.md)을 참조한다.

## D40 · 홈 문구

src/course/Course.tsx와 course.css에 확정한 제목과 설명을 적용했다. 모바일에서는 질문의 각 구절을 묶어 줄을 바꾼다.

## D39 · 공통 디자인 시스템

- [DESIGN.md](../../../DESIGN.md)를 개선 화면에 맞춰 전면 갱신했다. .impeccable/design.json의 패널 예시 10개와 문서 지문도 갱신했다. 새 과정은 src/course/system.css를 사용한다. 구버전 전역 CSS와 전용 웹폰트는 src/Legacy.tsx 및 src/legacy.css를 통해 구버전 경로에서만 불러온다.
- Header.tsx와 Controls.tsx에 메뉴·검색·선택·학습 패널을 모았다. navigation.ts에서 검색 결과와 문단 주소를 관리한다. 각 장 뒤의 /1~6은 단계별 직접 링크다. readingPosition.ts에서 단계, 문단과 내부 오프셋을 장별로 저장한다.
- 새 과정과 로컬 #book 간 이동은 npm run test:course-system, 본문 흐름은 npm run test:delegation, 35장 목차는 npm run test:course로 검증한다. 자체 검증 기록은 [리뷰](../../ai-lab/reviews.md)에 있다.

## Impeccable 초기화

D36에 따라 신규 랜딩 페이지와 쇼케이스의 기본 제작 방식을 코드 우선으로 저장하고 .impeccable/config.json의 `buildPath` 값이 `code`인지 확인했다.

D35의 주 독자와 교육 목표, 기존 구현 범위와 계획을 [PRODUCT.md](../../../PRODUCT.md)에 기록했다. 로컬 Vite 앱의 Live 설정은 .impeccable/live/config.json에 있다. 제품 문서의 스키마·링크와 index.html의 삽입 위치를 확인했다. 초기화 과정에서 앱 화면은 변경하지 않았다.

## D38 · 35장 목차

6부 25장 스킬, 26장 MCP와 7부 31장 에이전트 환경 설계의 미리보기와 검색어를 추가했다. [세 장의 상세 집필안](../../ai-lab/agent-environment.md)을 참고한다. D41에서 세 장 모두 정식 본문으로 연결했다. 기존 장의 문자열 ID와 저장 키를 유지했다. 6부 6장, 7부 5장, 나머지 각 4장이다. 인덱스를 부 번호 × 4로 계산하지 않는다.

## 현재 구현

- [23장](http://127.0.0.1:5186/#course/chapter/delegation)은 6부 목차나 추천 질문의 미리보기에서 연다. src/course/Delegation.tsx가 본문과 참고서 및 실험실을 연결한다. Flow.tsx는 4단계 그림과 코드 추적, Comparison.tsx와 delegationModel.ts는 세 조건의 교육용 계산, delegation.css는 읽기 화면을 담당한다.
- 선택한 그림 단계·코드 줄·실험 조건은 세션 키 ai-lab.course.v1.delegation에 저장한다. 저장 차단 시 현재 화면의 상태로 동작한다. 본문과 참고서·실험실 간 이동은 초점과 위치를 복원한다. 로컬 서버에서 npm run test:delegation으로 확인한다.

- src/Root.tsx의 /와 #course에서 src/course/Course.tsx를 연다. catalog.ts에 8부 35장, 검색어, 원리, 비교 과제와 판단 기준을 담았다. Chip.tsx, Icon.tsx와 course.css는 새 화면 전용이다. index.html의 제목과 설명을 갱신했다.
- 추천 질문 4개, 부 선택, 검색과 단축키 /, 장별 미리보기, 이전·다음과 최근 장 다시 보기를 제공한다. 저장 키는 ai-lab.course.v1.preview다. 미리보기를 본 사실은 학습 완료로 계산하지 않는다.
- npm run dev -- --port 5186 실행 후 로컬 /에서 확인한다. npm run test:course는 로컬 서버만 대상으로 한다. [검증 기록](../../ai-lab/reviews.md)을 참고한다.
- src/book, src/journey, src/App.tsx 등 D33 이전 화면은 로컬 구버전이다. 구버전 읽기는 #book으로 분리했고 tests/book.mjs의 진입점도 맞췄다. 구버전 진도를 새 과정에 이전하지 않았다.

## 남은 검토

사용자 피드백과 보강 결과는 [장별 기록](../../ai-lab/chapter-reviews/README.md)에서 확인한다. 실제 업무에서의 학습 효과 평가는 별도다. 가상 수치를 실측으로 해석하지 않는다. 향후 모델이나 제품 명령이 변경되면 해당 장의 출처와 적용 범위를 다시 확인한다.

[구버전 인수인계 원문](legacy.md)은 과거 이력 조회용이다.
