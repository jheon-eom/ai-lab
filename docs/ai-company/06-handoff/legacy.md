> **구버전 기록 · D33 이전** — 아래의 현재 상태, 작업 순서, 완료 표시는 구버전에만 해당한다. [새 구현 기준과 인수인계](../../ai-lab/README.md)

# 새 세션 인수인계

기록일 2026-12-31 · **프롤로그·Bigram·Trigram·샘플링·모델 평가·뉴런·벡터와 행렬 리뷰 완료, D27·D28 교육 원칙 확정, 개발 로드맵 리뷰 완료, 공통 실습 시안 리뷰 완료 · 프롤로그 본편 개편 리뷰 완료 · Bigram 개편 리뷰 완료 · Trigram 개편 리뷰 완료 · 샘플링 개편 리뷰 완료 · 모델 평가 개편 리뷰 완료 · 뉴런 개편 리뷰 완료 · 벡터와 행렬 개편 리뷰 완료 · 02.03 활성화 함수와 MLP 리뷰 완료 · 임베딩 리뷰 완료 · Softmax 리뷰 완료 · 순전파와 역전파 리뷰 완료 · 최적화 리뷰 완료 · 신경망 언어 모델 리뷰 완료 · RNN 리뷰 완료 · Q·K·V 리뷰 완료 · Self-Attention 리뷰 완료 · 인과 마스크 리뷰 완료 · 멀티 헤드 어텐션 리뷰 완료 · 위치 정보와 RoPE 리뷰 완료 · Transformer 블록 리뷰 완료 · 디코더 리뷰 완료 · 데이터 정제 리뷰 완료 · BPE 토큰화부터 최종 프로젝트까지 자체 검증 완료 · D30 연속 진행**

## 새 세션에서 바로 이어갈 지점

- 2026-12-31 D32에 따라 [읽기 화면](https://build-llm.pages.dev/)에 AI Lab의 프롤로그 그림과 어두운 배경, 민트색 로고 및 상단 메뉴를 복원했다. 목차 검색은 상단 로드맵에서 연다. 실습과 읽기는 `src/journey/theme.css`, `Artwork.tsx`, `GuideIcon.tsx`를 공유한다. 본문·코드·그림의 설명 순서는 그대로다.

- 2026-12-31 D31을 적용했다. [읽기 첫 화면](https://build-llm.pages.dev/)과 [그림 예시](https://build-llm.pages.dev/#book/position)는 `src/book`에서 관리한다. 목차는 기존 parts와 lessons를 공유한다. 본문은 pages.ts, 추가 설명은 insights.ts, 세 단계 그림은 Figure.tsx에 있다. Python 예제의 빈 줄은 그림 단계의 경계다. `BASE=http://127.0.0.1:5183 npm run test:book`으로 대조한다. 기존 실습은 `#lab/start`에서 계속 제공한다.

- 2026-12-31 공식 실습 주소를 [build-llm.pages.dev](https://build-llm.pages.dev/)로 변경했다. Cloudflare Pages의 build-llm 프로젝트는 GitHub main을 자동 배포한다. 기존 ai-layers 프로젝트도 이전 링크를 위해 유지한다.

- 2026-12-30 [난이도와 설명 순서](../03-curriculum/playbook.md)를 보완했다. [역전파](http://127.0.0.1:5183/#lab/backprop-gradient)에서 예제를 펼치고 [업무 명세](http://127.0.0.1:5183/#lab/spec)에서 예측 전후 설명 순서를 확인할 수 있다. `npm run test:warmup`은 프롤로그부터 최종 프로젝트까지 연속 이동하며 예제가 중복되거나 첫 판단에 노출되는지도 확인한다.

- 2026-12-30 [챕터 연결과 스토리](../03-curriculum/product-story.md)를 보완했다. [프롤로그](http://127.0.0.1:5183/#lab/start)에서 시작해 같은 탭에서 이어야 실제 선택이 회고에 남는다. D30에 따라 자체 검증 후 main에 반영한다.

- 2026-12-30 전체 실습 UI/UX 점검을 마쳤다. [긴 화면의 바로가기](http://127.0.0.1:5183/#lab/bpe-code) · [개발 로드맵](http://127.0.0.1:5183/#lab/roadmap/09). 점검 범위와 회귀 검사는 아래 화면 이동 절에 기록했다.

- 2026-12-30 전체 코드 설명 점검을 마쳤다. [코드 해설 보기](http://127.0.0.1:5183/#lab/backprop-code) · [공통 학습 동작](../04-design/practice.md). 사용자의 리뷰 대기 없이 D30 방식으로 진행한다.

- 2026-12-30 실무 활용 패널을 보완했다. [업무 판단 사례와 비용 비교 기준](../03-curriculum/workflow-practice.md) · [최종 프로젝트의 실무 활용 열기](http://127.0.0.1:5183/#lab/deploy-apply)에서 상단 실무 활용을 선택한다. D30에 따라 자체 검증 후 main에 반영한다.

- 2026-12-30 전체 이론 학습·원리 참고서 점검을 마쳤다. [참고서 계산 예시](http://127.0.0.1:5183/#lab/attention-weights) · [사용 방법](../03-curriculum/learning-goals.md). 아래 전체 학습 패널 절에 변경 범위와 검증 방법을 남겼다.

- 2026-12-30 사용자 피드백에 따라 23~32번을 다섯 단계로 확장했다. 총 142개 화면이다. [23번 시작](http://127.0.0.1:5183/#lab/sequence) · [실습별 추적](../03-curriculum/implementation-practice.md). 아래의 132개 화면은 확장 전 검증 이력이다.

- 2026-12-30 전체 품질 점검을 마쳤다. 신규 점검 방법과 결과는 아래 전체 실습 점검 절을 참고한다.

- D30에 따라 사용자 리뷰와 다음 작업 승인 대기 없이 진행한다. 원격 main에서 BPE 65b7b5c를 확인하고 23~32 실습을 연결했다. [시퀀스와 배치](http://127.0.0.1:5183/#lab/sequence)에서 [최종 프로젝트](http://127.0.0.1:5183/#lab/deploy)까지 진행할 수 있다. 현재 작업은 main에서 계속한다. 시작할 때 `git status -sb`와 `git log -1 --oneline`으로 이후 변경도 확인한다.
- **공통 실습 시안 리뷰 완료 · 프롤로그 본편 적용 승인**　2026-12-28 다음 작업 요청에 따라 [설계안](../04-design/practice.md)과 [클릭 시안](http://127.0.0.1:5183/docs/ai-company/04-design/practice.html)을 작성했다. docs/ai-company/04-design/practice.html은 앱과 별도다. node tests/practice-design.mjs로 375·760·1360px에서 전체 흐름과 760px 접근성 검사를 통과했다. npm run lint 통과.
- 2026-12-28 사용자가 시안 리뷰 완료와 프롤로그 본편 적용을 요청했다. 이후 여섯 실습 개편을 마치고 신규 실습을 재개했다.
- **확정과 구현 구분**　D27·D28은 확정됐다. 로드맵에서 90개 활동을 미리 볼 수 있다. 첫 시도와 재도전을 기록·비교하는 흐름은 프롤로그와 Bigram, Trigram, 샘플링, 모델 평가, 뉴런, 벡터와 행렬, 활성화 함수와 MLP, 임베딩, Softmax, 순전파와 역전파, 최적화, 신경망 언어 모델, RNN, Q·K·V, Self-Attention, 인과 마스크, 멀티 헤드 어텐션, 위치 정보와 RoPE, Transformer 블록, 디코더, 데이터 정제, BPE 토큰화 및 나머지 23~32 실습에 구현했다. [진행 기준](../03-curriculum/playbook.md)과 [기술별 실습표](../03-curriculum/implementation-practice.md)를 참고한다.
- [앱](http://127.0.0.1:5183/)과 [로드맵](http://127.0.0.1:5183/#lab/roadmap/04)은 로컬 주소다. 서버 상태를 확인하고 필요하면 저장소 루트에서 `npm run dev -- --host 127.0.0.1 --port 5183 --strictPort`로 시작한다.

## 과제 전환과 제품 이야기 · 2026-12-30

src/journey/story/chapters.ts는 33개 과제의 배경·배운 점·다음 질문, 13개 개발자 전환, 직전 과제보다 앞선 기록을 다시 쓰는 12개 연결을 관리한다. roadmapData.ts의 장별 질문도 이 문구를 사용한다. Story.tsx와 Closing.tsx, story.css는 과제 앞뒤와 최종 고객 미리보기를 표시한다. Journey.tsx의 현재 상태에서 log.ts가 기록을 만든다. 선택지, 판정 문구, 채점 계산은 본문과 공유한다. 새로운 영구 저장소는 없다.

`npm run test:story`는 직접 진입, 기록 누락, 부분 진행, 보류 및 복구, 고객 화면과 초기화를 확인한다. `tests/journey.mjs`는 전체 진행 중 다음 버튼과 전환 대상의 일치, 직전 기록, 6부 회고를 검사한다. 이름과 순서를 바꿀 때는 이 검사와 로드맵을 함께 확인한다.

전체 경로 기본 검사는 1360·375·760px에서 통과했다. 결말과 이전 과제 연결을 추가한 최종 빌드에서는 1360·375px에서 32개 전환과 12개 재연결, 6부 33개 회고 기록을 확인했다. 전용 스토리 검사는 320·760·1360px, 142개 화면 사용성 검사는 다섯 너비에서 통과했다. 로드맵, 후반 실습, 360개 추적 설정, 빌드와 린트도 통과했다.

## 화면 이동과 사용성 · 2026-12-30

src/journey/Journey.tsx, PageShortcuts.tsx와 usability.css가 긴 본문에만 바로가기를 표시한다. 노출된 구역과 화면 높이에 따라 재계산하며 Workshop.tsx와 traces/TraceLab.tsx의 data-judgment는 판정 위치를 지정한다. Bpe.tsx의 토큰 목록이 줄바꿈돼도 번호를 읽을 수 있게 했다. GuideDrawer.tsx는 열기 전에 호출 버튼에 초점을 두고 브라우저의 기본 복귀 동작을 사용한다. 비동기 닫기에서 다시 초점을 옮기면 이후에 연 패널을 방해할 수 있다. PracticeForm.tsx는 동적 필수 질문 수를 계산한다. Roadmap.tsx와 roadmap.css는 실습 번호, 이름과 과제명 검색을 지원한다.

`npm run test:usability`는 기본 서버 5183에서 320·375·768·1024·1360px로 142개 화면을 검사한다. 헤더 배치, 문구 겹침, 출력 잘림, 좁은 화면의 터치 영역, 본문 및 학습 패널 바로가기, 초점과 복귀, 응답 수와 로드맵 검색을 확인한다. tests/roadmap.mjs와 tests/code-reading.mjs, tests/inspect-journey.mjs, tests/study.mjs, tests/field.mjs, tests/workshops.mjs도 통과했다. 전체 학습 경로는 1360·375·760px에서 통과했다. 이후 패널 복귀와 초기화 선택을 보완하고 375px에서 기록 유지와 삭제를 각각 확인했다. 812×375 가로 모드의 BPE 결과도 확인했다. Chromium의 화면 크기와 터치 환경을 모사한 결과다.

## 전체 코드 설명 · 2026-12-30

src/journey/SourceFile.tsx와 code/의 행별 해설표·문법 풀이·스타일을 함께 관리한다. 해설표의 행 번호는 1부터 시작한다. 코드 행을 추가·삭제할 때 path의 바로가기와 links의 관련 행도 맞춘다. chat.py, vocab.py, backoff.py는 짧은 버전의 행 수도 확인한다. 프로덕션에서는 Workshop을 후반 과제 진입 시 불러온다.

Mission·Prologue는 prologueData의 동일한 후보 조각을 참조한다. 샘플링은 현재 추첨 순서, 검증 메모는 실제 평가 함수의 손실로 설명한다. 행별 계산과 생략 분기는 해당 *Data.ts, 후반부는 Workshop.tsx와 traces/에서 확인한다. 독립 코드 파일은 `*_rules.py`로 표시해 이전 chat.py와 generate.py가 섞이지 않도록 했다.

`npm run test:code-reading`은 5183에서 실행하며 BASE로 주소를 바꿀 수 있다. 320·1360px에서 파일 전환과 줄 해설, 문법 펼치기, 관련 줄 초점과 Esc 복귀를 검증한다. 개별 실습 검사에서 tests/bpe.mjs가 닫힌 이론 패널의 같은 문장을 먼저 찾는 문제를 고쳐 표시된 본문을 검사하도록 했다. BPE 280개 구성과 4개 너비 재검증을 통과했다.

전체 경로 142개 화면은 Chromium 1360·375·760px에서, 로드맵은 1360·375·320·760px에서 통과했다. 후속 문법 보완까지 적용한 전용 검사에서 화면 너비마다 49개 파일의 496행과 문법 풀이 272곳을 확인했다. 후반부 Python 추적과 화면 계산은 360개 설정에서 일치했다.

## 실무 활용 패널 · 2026-12-30

Journey.tsx에서 본문 기록을 FieldNote.tsx로 전달한다. src/journey/field의 cases.ts는 이전 92개 화면, featureCases.ts와 operations.ts, workshops.ts는 23~32번의 선택별 사례를 관리한다. Decision.tsx의 두 대응은 패널 안에서만 선택한다. templates.ts는 과제별 요청서, comparisons.ts와 CostComparison.tsx는 가상 비용과 검토 시간 계산, field-note.css는 좁은 화면의 배치를 담당한다.

전체 학습 경로를 1360·375·760px에서, 로드맵을 1360·375·320·760px에서 확인했다. 요청서와 검토 계획을 보강한 뒤 전용 검사와 tests/workshops.mjs를 다시 통과했다. 375px에서 후반 열 실습의 선택 행과 버전별 결과도 대조했다.

전용 검사 `npm run test:field`는 기본 서버 5183에서 320·1360px로 전체 패널의 양쪽 대응과 피드백, 요청서, 33개 비교, 3개 물량, 키보드 복귀를 확인한다. 65개 기능과 360개 추적 설정의 일치도 검사한다. 대표 여섯 화면은 320px에서 펼친 상태로 axe를 실행한다. 테스트는 Chromium의 화면 동작과 예시 계산을 확인하며 실제 요금과 학습 효과를 측정하지 않는다.

## 전체 학습 패널 · 2026-12-30

src/journey/study의 concepts.ts와 checks.ts는 과제별 개념과 초기 92개 화면의 확인 질문을 관리한다. 후반 50개 화면은 workshopNotes.ts, contrasts.ts, features.ts에서 현재 단계와 선택에 따라 구성한다. Journey.tsx가 현재 기록을 Theory.tsx와 Principles.tsx로 넘긴다. Study.tsx와 study.css는 해설과 기호 풀이를 표시한다. Calculator.tsx는 참고서에서 펼칠 때만 불러오며 본문과 독립적으로 계산한다. 실습 시작 경로는 routes.ts의 lab.id를 사용한다. 경로 문자열은 기존과 같다.

`npm run test:study`로 320·1360px에서 142개 화면의 두 패널과 계산 예시, 해설, 가로 넘침, 초점과 본문 복귀를 확인한다. 65개 기능 전환과 360개 설정의 추적 기록도 대조한다. 앱을 5183 이외 포트로 띄웠다면 BASE로 주소를 지정한다. 전체 경로는 tests/journey.mjs로 1360·375·760px, 로드맵은 네 너비에서 통과했다. 계산 예시 추가 후에는 전용 검사와 tests/workshops.mjs를 다시 실행했다. 760px의 펼친 패널은 프롤로그·역전파·Self-Attention·캐시·최종 프로젝트에서 axe 검사를 통과했다. 이 검사는 학습자의 이해도까지 측정하지 않는다.

## 후반부 실행 추적 · 2026-12-30

src/journey/traces의 briefs.ts에서 첫 예상과 원자료를 관리한다. training.ts, service.ts, operations.ts에 10개 과제의 입력 변환·기록·Python 예시·판정 로직을 담았다. TraceLab.tsx와 trace.css는 그래프와 실행 행, 줄 해설, 기준 저장·복원과 재도전 결과를 표시한다. Workshop.tsx, workshopState.ts, workshops.ts, Journey.tsx와 세 학습 패널, roadmapData.ts, 커리큘럼을 함께 갱신했다. 기존 링크는 유지하고 각 과제의 -code와 -compare 사이에 -trace를 넣었다.

코드 변경 단계의 개별 예시 65개 중 열 개는 조건별 추적으로 이어진다. 23번은 정제한 문서와 BPE ID를 사용한다. 나머지 과제도 준비된 입력값을 브라우저에서 계산하며 실제 모델 호출과 계정 변경은 없다. 한 탭 내 상태만 유지한다.

tests/journey.mjs의 전체 흐름을 1360·375·760px에서 통과했다. 그래프와 운영 설정 연결을 보강한 뒤 후반부와 경로 검사를 재실행했다. 375px에서 추적 파일의 85개 코드 행 해설과 360가지 설정의 표시값도 확인했다.

검증은 `npm run test:trace-values`로 360개 조합의 result와 대표 정답을 검사한다. 이 개발자용 검사에만 python3가 필요하다. `npm run test:workshops`는 후반 50개 화면을 확인한다. `npm run test:inspect-journey`는 142개 경로와 기본 파일 46곳, 양식 14곳을 세 너비에서 확인한다. 로드맵 탐색은 네 너비에서 검사했다.

## 전체 실습 점검 · 2026-12-30

[점검 결과](../07-reviews/README.md#전체-실습-품질-점검--2026-12-30--자체-검증) · D30에 따라 사용자 승인 대기 없이 진행한다. 기준 커밋 0b57a7a 이후 src/journey의 PracticeForm·mission.css, SourceFile, Journey, Workshop·workshop.css와 workshopState·workshopReview·workshops, 세 패널 및 Mission을 보완했다.

- 공통 변경 후 tests/journey.mjs를 1360·375·760px로 나눠 실행해 통과했다. 후속 패널과 기록 보완은 아래 추가 검사로 확인했다. 320px에서 프롤로그의 근거 없는 단정 1건과 32토큰이 최종 프로젝트에 이어지는 것도 확인했다.
- `npm run test:inspect-journey`는 Chromium 320·768·1360px에서 132개 경로를 확인한다. 화면 너비마다 첫 시도 양식 14개에서 미응답 초점과 기본으로 열린 파일 36곳에서 키보드 이동·해설 일치를 검사한다.
- `npm run test:workshops`는 320·760·1360px에서 65개 기능과 세 패널, 두 방식의 비교 조합, 채택 기록과 30개 추가 조건을 확인한다. 760px는 axe 검사를 포함한다. 14~22번은 tests/qkv.mjs부터 tests/bpe.mjs까지 개별 검사를 수행했다. 로드맵은 1360·375·320·760px로 확인했다.
- 같은 탭에서만 기록이 이어진다. 최종 프로젝트에서 이전 답변과 현재의 고정 비교 예시를 구분한다. 추가 조건은 시뮬레이션이며 실측치가 아니다.

## 9~18장 · 23~32 실습 · 2026-12-29

src/journey/workshops.ts의 실행 기록과 Workshop.tsx, workshopState.ts, workshop.css를 공통으로 사용한다. routes.ts와 Journey.tsx에 40개 화면을 추가하고 이론·참고서·실무 활용, roadmapData.ts와 커리큘럼을 맞췄다. 시퀀스 화면에서 실제 bpeData의 정제 자료를 사용한다. 최종 프로젝트는 이전 출근길·주문 분석 선택이 있으면 불러오고 별도의 고정 사례로 배포 판단 보고서를 만든다.

모든 비용과 기록은 교육용이다. 한 탭에서 이동할 때 기록을 유지한다. 새로고침, 다른 탭, 전체 다시 시작 후에는 초기화된다. 기술별 전환과 업무 비교의 두 버전은 독립적으로 재생된다. 6부 18장 모두 플레이 경로가 있다. 기존 #home은 개편 중 호환용으로 유지한다.

빌드·린트 통과. Chromium에서 npm run test:journey로 132개 화면을 1360·375·760px에서 검증했다. 보고서와 지연 판정을 보강한 뒤 신규 화면은 별도 기능 검사로 다시 확인했다. `BASE=http://127.0.0.1:5183 npm run test:roadmap`으로 1360·375·320·760px에서 탐색과 복귀를 확인했다. `npm run test:workshops`는 320·760·1360px에서 65개 기능의 줄 해설, 버전 전환, 운영 결과, 세 패널 복귀와 보고서를 확인한다. 760px는 axe 검사를 포함한다. tests/bpe.mjs의 원문 복원과 네 화면 너비 검증도 통과했다.

## BPE 토큰화 · 2026-12-29

[22 시작](http://127.0.0.1:5183/#lab/bpe) · [9장 로드맵](http://127.0.0.1:5183/#lab/roadmap/09) · 자체 검증 완료. D30에 따라 04.03 시퀀스와 배치로 이어간다.

src/journey/Bpe.tsx, bpeData.ts, bpe.css에서 cleanData.ts의 정제된 학습 자료로 바이트 쌍 병합 규칙을 만든다. Journey.tsx의 CleanState와 BpeState로 이전 평가와 첫 묶음·재도전을 확인한다. 새로고침하면 기록이 사라진다. 다음 실습에서는 이 기록과 corpus, encode를 이어 사용한다. routes.ts, roadmapData.ts, Theory.tsx, Principles.tsx, FieldNote.tsx와 9장 커리큘럼, 실습표, 학습 목표와 진행 기준을 갱신했다.

tests/bpe.mjs(320·375·760·1360px), npm run test:roadmap(1360·375·320·760px)을 통과했다. 20회차 × 7개 입력 × 2가지 순서의 토큰 ID를 Python으로 대조했고 280가지 원문 복원과 10가지 묶음·토크나이저 조합을 확인했다. 빌드·린트와 tests/clean.mjs도 통과했다. tests/journey.mjs로 빌드 미리보기의 92개 화면을 1360·375·760px에서 확인했다. 760px는 axe 검사를 포함한다. 빈도 순위와 원문 복원 표시를 추가한 뒤 9장 두 실습을 세 너비에서 다시 검증했다.

## 데이터 정제 · 2026-12-29

[21 시작](http://127.0.0.1:5183/#lab/clean) · [9장 로드맵](http://127.0.0.1:5183/#lab/roadmap/09) · 2026-12-29 사용자 리뷰 완료. 사용자가 푸시 후 04.02 BPE 진행을 요청했다.

src/journey/Clean.tsx, cleanData.ts, clean.css에서 메모 8건의 출처와 원본을 추적한다. notes.jsonl에서 선택한 행을 clean.py에서 추적하고 두 검사를 각각 켤 수 있다. Journey.tsx의 CleanState가 첫 예상과 평가 기준, 재도전 문서, 판정과 응용을 보관한다. 새로고침하면 기록이 사라진다. 후속 9장 과제에는 이 기록을 연결하고 어휘 생성은 정제 후 학습용 문서만 사용한다. routes.ts, roadmapData.ts, Theory.tsx, Principles.tsx, FieldNote.tsx와 9장 커리큘럼, 실습표, 학습 목표와 진행 기준을 갱신했다.

tests/clean.mjs(320·375·760·1360px), npm run test:roadmap(1360·375·320·760px)을 통과했다. 32개 문서 처리 경로와 비어 있지 않은 평가표 31가지를 검사했고, 별도 Python 실행으로 네 설정의 학습·평가 문서 ID가 일치함을 확인했다. 빌드·린트와 tests/decoder.mjs도 통과했다. tests/journey.mjs로 빌드 미리보기의 88개 화면을 1360·375·760px에서 확인했다. 760px는 axe 검사를 포함한다. 파일 간 문서 선택 연동 후 9장 네 단계를 세 너비로 다시 검증했다.

## 디코더 · 2026-12-29

[20 시작](http://127.0.0.1:5183/#lab/decoder) · [8장 로드맵](http://127.0.0.1:5183/#lab/roadmap/08) · 2026-12-29 사용자 리뷰 완료. 사용자가 푸시 후 9장 04.01 데이터 정제 진행을 요청했다.

src/journey/Decoder.tsx, decoderData.ts, decoder.css에 사건 E의 길이 제한 비교와 수동 생성을 구현했다. blockData.ts의 lastBlock으로 19와 20의 마지막 위치 계산을 공유한다. Block.tsx의 ChapterRecord로 8장 이전 기록을 열고 Journey.tsx의 DecoderState로 생성 차례와 첫 선택·재도전을 보관한다. 새로고침하면 기록은 사라진다. routes.ts, roadmapData.ts, Theory.tsx, Principles.tsx, FieldNote.tsx와 8장 커리큘럼, 실습표, 학습 목표와 진행 기준을 갱신했다.

tests/decoder.mjs(320·375·760·1360px), npm run test:roadmap(1360·375·320·760px)을 통과했다. 별도 NumPy 환경에서 decoder.py 세 버전 16단계의 입력 ID, 블록 출력과 로짓, 출력 문구를 대조했다. 빌드·린트와 tests/block.mjs도 통과했다. tests/journey.mjs로 빌드 미리보기의 84개 화면을 1360·375·760px에서 확인했다. 760px는 axe 검사를 포함한다. 입력 길이 표시를 보완한 뒤 8장 다섯 실습을 세 너비에서 다시 확인했다.

## Transformer 블록 · 2026-12-29

[19 시작](http://127.0.0.1:5183/#lab/block) · [8장 로드맵](http://127.0.0.1:5183/#lab/roadmap/08) · 2026-12-29 사용자 리뷰 완료. 사용자가 다음 실습인 03.09 디코더 진행을 요청했다.

src/journey/Block.tsx, blockData.ts, block.css에서 사건 E의 운영 메모와 다섯 버전을 비교한다. Position.tsx의 IncidentRecord를 공유하고 Journey.tsx에서 위치 정보 실습까지의 기록을 연결했다. 첫 버전과 재도전은 BlockState에 둔다. 직접 시작하면 기준 사건을 쓰고 새로고침하면 기록은 사라진다. 후속 디코더에서도 8장 기록을 유지한다. routes.ts, roadmapData.ts, Theory.tsx, Principles.tsx, FieldNote.tsx와 8장 커리큘럼, 실습표, 학습 목표와 진행 기준을 갱신했다.

tests/block.mjs(320·375·760·1360px), npm run test:roadmap(1360·375·320·760px)을 통과했다. 별도 NumPy 환경에서 block.py 다섯 버전의 중간값과 출력 45개를 대조했다. 빌드·린트와 tests/position.mjs를 통과했다. tests/journey.mjs로 빌드 미리보기의 80개 화면을 1360·375·760px에서 확인했다. 760px는 axe 검사를 포함한다. 잔차 경로 그림을 추가한 뒤 8장 네 실습의 연결을 세 너비로 다시 검증했다.

## 위치 정보와 RoPE · 2026-12-29

[18 시작](http://127.0.0.1:5183/#lab/position) · [8장 로드맵](http://127.0.0.1:5183/#lab/roadmap/08) · 2026-12-29 사용자 리뷰 완료. 사용자가 다음 실습인 03.08 Transformer 블록 진행을 요청했다.

src/journey/Position.tsx, positionData.ts, position.css에서 두 측정값의 순서와 위치 신호를 비교한다. Journey.tsx의 MaskState와 HeadsState에서 앞선 평가와 인용 기록을 불러오고 PositionState에 첫 입력과 재도전을 남긴다. 직접 시작하면 기준 사건을 쓰고 새로고침하면 기록은 사라진다. 8장 후속 과제에도 이를 연결한다. routes.ts, roadmapData.ts, Theory.tsx, Principles.tsx, FieldNote.tsx와 8장 커리큘럼, 실습표, 학습 목표와 진행 기준을 갱신했다.

빌드·린트와 tests/position.mjs(320·375·760·1360px), npm run test:roadmap(1360·375·320·760px)을 통과했다. NumPy에서 position.py 16가지 조합의 내적과 가중치, 출력이 일치했다. tests/journey.mjs로 빌드 미리보기의 76개 화면을 1360·375·760px에서 확인했다. 760px는 axe 검사를 포함한다. 계산식 추가 후 8장 세 실습의 연결과 tests/mask.mjs, tests/heads.mjs도 다시 통과했다.

## 멀티 헤드 어텐션 · 2026-12-29

[17 시작](http://127.0.0.1:5183/#lab/heads) · [8장 로드맵](http://127.0.0.1:5183/#lab/roadmap/08) · 2026-12-29 사용자 리뷰 완료. 사용자가 푸시 후 03.07 위치 정보와 RoPE 진행을 요청했다.

src/journey/Heads.tsx, headsData.ts, heads.css에서 두 헤드의 계산과 출력 투영을 비교한다. Journey.tsx의 MaskState에 남은 첫 입력·재도전·배포 결정을 표시하고 HeadsState에 사건 E 요청과 검증 기록을 유지한다. 직접 시작하면 기준 사건을 쓰고 새로고침하면 기록은 사라진다. 8장 후속 과제에도 두 기록을 연결한다. routes.ts, roadmapData.ts, Theory.tsx, Principles.tsx, FieldNote.tsx와 8장 커리큘럼, 실습표, 학습 목표와 진행 기준을 갱신했다.

빌드·린트와 tests/heads.mjs(320·375·760·1360px), tests/mask.mjs(375·760·1360px), npm run test:roadmap(1360·375·320·760px)을 통과했다. 별도 NumPy 환경에서 heads.py 6개 조합의 헤드별 가중합과 출력 벡터가 일치했다. tests/journey.mjs로 빌드 미리보기의 72개 화면을 1360·375·760px에서 확인했다. 760px는 axe 검사를 포함한다. 출력 산식 추가 후 인과 마스크부터 멀티 헤드까지 세 너비에서 다시 통과했다.

## 인과 마스크 · 2026-12-29

[16 시작](http://127.0.0.1:5183/#lab/mask) · [8장 로드맵](http://127.0.0.1:5183/#lab/roadmap/08) · 2026-12-29 사용자 리뷰 완료. 사용자가 푸시 후 03.06 여러 헤드 진행을 요청했다.

src/journey/Mask.tsx, maskData.ts, mask.css에서 장애 예측 평가, 가중치 표, mask.py, 재평가와 상담 응용을 구현했다. Journey.tsx의 MaskState에 첫 입력·배포 판단·원인 예상과 재도전을 보관한다. 새로고침하면 기록은 사라진다. 8장 후속 과제에서도 이 기록을 이어 쓴다. routes.ts, roadmapData.ts, Theory.tsx, Principles.tsx, FieldNote.tsx와 8장 커리큘럼, 실습표, 학습 목표와 진행 기준을 갱신했다.

빌드·린트와 tests/mask.mjs(375·760·1360px, 760px axe), npm run test:roadmap(1360·375·320·760px)을 통과했다. 별도 NumPy 환경에서 16가지 mask.py 설정의 가중치와 출력이 일치했다. 빌드 미리보기에서 tests/journey.mjs의 68개 화면을 1360·375·760px에서 확인했다. 760px는 axe를 포함한다. tests/attention.mjs도 통과했고 인과 마스크 네 단계는 320px에서 가로 넘침이 없었다.

## Self-Attention · 2026-12-29

[15 시작](http://127.0.0.1:5183/#lab/attention) · [7장 로드맵](http://127.0.0.1:5183/#lab/roadmap/07) · 2026-12-29 사용자 리뷰 완료. 사용자가 푸시 후 8장 03.05 인과 마스크 진행을 요청했다.

src/journey/Attention.tsx, attentionData.ts, attention.css에서 결재 메모와 장애 로그를 비교한다. RNN의 발췌와 Q·K·V 질문을 이어받으며 새로고침하면 기록이 사라진다. 직접 시작할 때는 1·6행이 기준이다. Qkv.tsx와 선택 버튼(Choices.tsx), 질문 목록(qkvData.ts)을 공유한다. Journey.tsx, routes.ts, roadmapData.ts, 공통 패널 세 개와 7장 커리큘럼을 갱신했다. src/Root.tsx에서 기존 App을 해당 경로 진입 시 로드해 초기 JS가 500.76kB에서 317.24kB로 줄었다.

빌드·린트와 tests/attention.mjs, tests/qkv.mjs를 통과했다. 375·760·1360px에서 조작과 초기화를, 760px에서 axe를 확인했다. 63가지 로그 발췌를 검사했고 별도 NumPy 환경에서 12개 조합의 첫 행 가중치와 기여량, 출력이 모두 일치했다. npm run test:roadmap은 1360·375·320·760px에서 통과했다. 빌드 미리보기에서 tests/journey.mjs의 64개 화면을 1360·375·760px에서 확인했다. 기존 31개 챕터와 앱 지연 로드, 새 실습 복귀도 확인했다.

## Q·K·V · 2026-12-29

[14 시작](http://127.0.0.1:5183/#lab/qkv) · [7장 로드맵](http://127.0.0.1:5183/#lab/roadmap/07) · 2026-12-29 사용자 리뷰 완료. 사용자가 푸시 후 03.04 Self-Attention 진행을 요청했다.

src/journey/Qkv.tsx와 qkvData.ts에서 메모의 질문과 근거, 값을 투영한다. Journey.tsx에서 이전 LogRecord를 유지한다. 직접 시작하면 1·6행을 쓰며 새로고침하면 기록은 사라진다. 질문 기록에서 Q·K·V만 초기화할 수 있다. routes.ts, roadmapData.ts와 학습 패널 세 개, 7장 커리큘럼과 실습표를 갱신했다.

빌드·린트, tests/qkv.mjs(375·760·1360px, 760px axe), npm run test:roadmap(1360·375·320·760px) 통과. 별도 NumPy 환경에서 qkv.py의 12개 조합을 검증했다. tests/journey.mjs는 빌드 미리보기에서 60개 화면을 1360·375·760px로 통과했다. 질문 기록과 초기화 보완 후 RNN부터 Q·K·V까지 세 너비로 재검증했다. tests/rnn.mjs도 통과했다.

## RNN · 2026-12-29

[13 시작](http://127.0.0.1:5183/#lab/rnn) · [7장 로드맵](http://127.0.0.1:5183/#lab/roadmap/07) · 2026-12-29 사용자 리뷰 완료. 03.02 임베딩은 실습 08에서 리뷰를 마쳤다. 사용자가 푸시 후 03.03 Q·K·V 진행을 요청했다. 같은 7장의 후속 과제에는 LogRecord로 첫 입력과 재도전 결과를 연결한다.

src/journey/routes.ts, Journey.tsx, roadmapData.ts와 학습 패널 세 개를 갱신했다. Rnn.tsx, rnnData.ts, rnn.css에서 12의 결재 문구를 이어 받아 8개 토큰의 상태를 수동으로 추적한다. rnn.py 7행의 전달을 끊거나 단서 위치를 바꿔 비교한다. LogPractice.tsx에서는 첫 입력으로 앞 세 행, 뒤 세 행, 전체, 첫 행과 마지막 행을 고를 수 있다. 재도전은 행별로 발췌하며 원문 순서를 유지한다. 교육용 가정은 7장 커리큘럼에 정리했다. 새로고침하면 기록이 사라진다.

npm run build, npm run lint, tests/language.mjs와 npm run test:roadmap(1360·375·320·760px)을 통과했다. tests/journey.mjs는 빌드 미리보기에서 56개 화면을 1360·375·760px로 확인했다. 첫 선택지 추가 후 RNN 구간을 세 너비로 다시 통과했다. 760px는 axe 검사를 포함한다. tests/rnn.mjs로 메모 8종, 토큰 해설 64가지, 비어 있지 않은 로그 발췌 63종을 검사했다. 첫 성공과 유지·개선·악화, 인계, 초기화를 세 화면 너비에서 확인했다. 별도 Python 환경에서 rnn.py 8종의 최종 상태와 출력이 일치했다.

## 신경망 언어 모델 · 2026-12-29

[12 시작](http://127.0.0.1:5183/#lab/language) · [6장 로드맵](http://127.0.0.1:5183/#lab/roadmap/06) · 2026-12-29 사용자 리뷰 완료. 사용자가 커밋·푸시와 03.01 RNN 진행을 요청했다.

src/journey/routes.ts, Journey.tsx, roadmapData.ts와 공통 패널 세 개를 갱신했다. Language.tsx, languageData.ts, language.css에서 04의 Trigram과 검증 메모, 10의 초기값, 11의 Adam 학습률 0.2와 4회 갱신 결과를 사용한다. generate.py 10행에서 생성기만 초기값에 고정하는 오류를 재현한다. LanguagePractice.tsx는 10·11의 기록, 모델과 표시 기준의 첫 선택, 재도전, 시기별 전후 분석과 결재 문구 인계를 연결한다. 다음 주 메모와 교체 기준은 교육용 가정이다. 새로고침하면 기록이 사라진다.

npm run build, npm run lint, 빌드 미리보기에서 tests/journey.mjs(1360·375·760px별 실행, 52개 화면과 760px axe 포함)를 통과했다. 개발 서버에서 tests/optimizer.mjs와 tests/backprop.mjs를 통과하고 tests/language.mjs로 두 시기의 18개 판정, 8개 파일 예시, 개선·유지·악화와 초기화를 확인했다. 별도 Python 환경에서 generate.py 예시 8개의 출력과 평균 손실을 대조했다. npm run test:roadmap은 1360·375·320·760px에서 통과했다.

## 최적화 · 2026-12-29

[11 시작](http://127.0.0.1:5183/#lab/optimizer) · [6장 로드맵](http://127.0.0.1:5183/#lab/roadmap/06) · 2026-12-29 사용자 리뷰 완료. 사용자가 커밋·푸시와 02.07 신경망 언어 모델 진행을 요청했다.

src/journey/routes.ts, Journey.tsx, roadmapData.ts와 학습 패널 세 개를 갱신했다. Optimizer.tsx, optimizerData.ts, optimizer.css에서 앞 실습의 두 메모와 검증 네 건을 재사용한다. 가중치 0.5에서 네 번씩 갱신하며 optimizer.py의 8행에서 갱신 규칙을 바꾼다. OptimizationPractice.tsx에서 앞 장의 판단 기록과 야간 학습 설정 선택, 재도전, 검색어 추천 예산 판정을 연결했다. 새로고침하면 기록이 사라진다. 손실 기준과 검색 예시는 교육용 가정이다.

npm run build, npm run lint, 빌드 미리보기에서 tests/journey.mjs(1360·375·760px별 실행, 48개 화면과 760px axe 포함), tests/backprop.mjs를 통과했다. 개발 서버에서 tests/optimizer.mjs로 16개 갱신의 수치 미분과 Adam 가중 평균, 개선·유지·악화, 보류, 초기화를 확인했다. 별도 Python 환경에서 16개 optimizer.py 예시를 실행해 가중치가 절대 오차 1e-12 안에서 일치했다. npm run test:roadmap은 1360·375·320·760px에서 통과했다.

## 순전파와 역전파 · 2026-12-29

[10 시작](http://127.0.0.1:5183/#lab/backprop) · [6장 로드맵](http://127.0.0.1:5183/#lab/roadmap/06) · 2026-12-29 사용자 리뷰 완료. 사용자가 커밋·푸시와 02.06 최적화 진행을 요청했다.

src/journey/routes.ts, Journey.tsx, roadmapData.ts에 6장의 첫 과제를 등록했다. Backprop.tsx, backpropData.ts, backprop.css에서 Softmax 기본 점수와 04 평가의 검증 메모를 사용한다. train.py 18행과 여섯 코드 단계를 수동 탐색한다. TrainingPractice.tsx에서 Softmax 기록, 환불 예시가 추가된 체크포인트 비교, 학습 요청과 신규 약어 판정을 연결한다. 학습 메뉴와 커리큘럼을 갱신했다. 실제 학습 서버는 사용하지 않는다. 새로고침하면 기록이 사라진다.

검증 완료 · npm run build, npm run lint, 최종 빌드 미리보기의 tests/journey.mjs(1360·375·760px별 실행, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), tests/backprop.mjs 통과. 개발 서버에서 tests/backprop.mjs와 tests/softmax.mjs 통과. 학습 메모 3종 × 학습률 3종 × 정상·전달 누락 2종을 검사하고 정상 기울기를 수치 미분과 대조했다. 2026-12-29 개발 서버에서 tests/backprop.mjs를 다시 통과했다. 별도 검증 환경에서 train.py 18개 예시를 NumPy 2.6.0으로 실행해 확률·학습 손실·기울기(dz, dh, du, dw)·갱신 후 가중치가 화면 계산값과 절대 오차 1e-12 이내로 일치함을 확인했다.

## Softmax · 2026-12-29

[09 시작](http://127.0.0.1:5183/#lab/softmax) · [5장 로드맵](http://127.0.0.1:5183/#lab/roadmap/05) · 2026-12-29 사용자 리뷰 완료. 순전파와 역전파 착수 승인.

src/journey/routes.ts, Journey.tsx, roadmapData.ts에 5장의 세 번째 과제를 등록했다. Softmax.tsx, softmaxData.ts, softmax.css에서 임베딩의 기본 점수, 03 샘플링의 추첨값과 04 평가의 메모를 다시 쓴다. softmax.py 12행의 해설과 다섯 실행 단계를 수동 탐색한다. ConfidencePractice.tsx는 MLP와 임베딩 기록, 전송 정책과 별도 배율 실험, 배포 승인 검증을 연결한다. 학습 메뉴 세 개와 커리큘럼을 함께 갱신했다. 실제 전송은 없으며 새로고침하면 기록이 사라진다.

검증 완료 · npm run build, npm run lint, 빌드 미리보기에서 tests/journey.mjs(1360·375·760px별 실행, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), tests/softmax.mjs 통과. 개발 서버에서 tests/softmax.mjs와 tests/embedding.mjs 통과. 추첨 위치 500개, 정책과 배율 12조합, 동점, 공통 이동과 손실을 확인했다. softmax.py 40개 예시는 Python 문법을 확인했다. NumPy 실행 검증은 하지 않았다.

## 임베딩 · 2026-12-29

[08 시작](http://127.0.0.1:5183/#lab/embedding) · [5장 로드맵](http://127.0.0.1:5183/#lab/roadmap/05) · 2026-12-29 사용자 리뷰 완료. Softmax 착수 승인.

src/journey/routes.ts, Journey.tsx, roadmapData.ts에 5장의 두 번째 과제를 등록했다. VersionPractice.tsx에서 MLP 기록을 다시 열고 변환기 교체와 사람 검토를 선택한다. Embedding.tsx, embeddingData.ts, embedding.css에서 토큰 두 개와 표의 행을 대조하고 embedding.py 18행을 설명한다. 다섯 문의의 처리 방식과 모델 표 변경을 나눠 보고 상품 기록 이관에 적용한다. 세 학습 메뉴와 커리큘럼을 함께 갱신했다. 새로고침하면 기록이 사라진다.

검증 완료 · npm run build, npm run lint, 빌드 미리보기의 tests/journey.mjs(1360·375·760px별 실행, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), tests/embedding.mjs 통과. 개발 서버에서 tests/mlp.mjs와 tests/embedding.mjs 통과. 메모·변환기 10조합의 Python 문법과 행 조회, 처리 방식·모델 표 8조합의 판정을 확인했다.

## 활성화 함수와 MLP · 2026-12-29

[07 시작](http://127.0.0.1:5183/#lab/mlp) · [5장 로드맵](http://127.0.0.1:5183/#lab/roadmap/05) · 2026-12-29 사용자 리뷰 완료. 임베딩 착수 승인.

src/journey/routes.ts, Journey.tsx, roadmapData.ts에서 5장의 첫 과제를 연결했다. BatchPractice.tsx의 야간 문의 결과를 이어서 DispatchPractice.tsx에서 첫 배정·가설·재도전·모델 교체·운영 판단·영어 문의 검증을 진행한다. Mlp.tsx, mlpData.ts, mlp.css에서 두 이진 단서의 XOR과 mlp.py 두 버전을 구현했다. Theory.tsx, Principles.tsx, FieldNote.tsx와 커리큘럼을 갱신했다. 기존 과제와 같이 브라우저에서 준비된 계산을 수동 탐색한다. 새로고침하면 선택이 초기화된다.

검증 완료 · npm run build, npm run lint, tests/journey.mjs(1360·375·760px, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), tests/matrix.mjs와 tests/mlp.mjs 통과. 최종 빌드에서 화면 너비별로 전체 흐름을 재검사했다. MLP 전용 검사는 뉴런 설정 729종, 네 입력과 코드 두 버전, 모델과 처리 방식 12조합, 복귀와 초기화를 포함한다.

## 벡터와 행렬 개편 · 2026-12-28

[실시간 추천 첫 시도](http://127.0.0.1:5183/#lab/matrix) · 2026-12-29 사용자 리뷰 완료. 02.03 착수 승인.

src/journey/BatchPractice.tsx와 Journey.tsx에서 실시간 추천 32건의 첫 선택·예상·원인, 재도전, 시간과 토큰 비교, 운영 판단 및 야간 문의 64건을 연결했다. Matrix.tsx와 matrixData.ts에서 뉴런 재도전 직전 설정을 가져오고, matrix.py에 입력 순서 오류를 재현하고 네 사례를 대조한다. 이전 기록이 없으면 초기값으로 비교한다. 개발용 설정 변경과 업무의 묶음 크기 효과를 분리했다. 세 학습 메뉴와 roadmapData.ts, 커리큘럼을 갱신했다. 새로고침하면 기록이 사라진다.

검증 완료 · npm run build, npm run lint, 빌드 미리보기에서 npm run test:journey(1360·375·760px, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), node tests/matrix.mjs 통과. 개발 서버에서 tests/neuron.mjs와 tests/matrix.mjs 통과. 뉴런 설정 343종 × 귤 가중치 4종 × 입력 4종에서 두 후보 점수와 입력 순서 반전 결과도 대조했다.

## 뉴런 개편 · 2026-12-28

[긴급 문의 첫 시도](http://127.0.0.1:5183/#lab/neuron) · 2026-12-28 사용자 리뷰 완료. 사용자가 벡터와 행렬 개편도 승인했다.

src/journey/Triage.tsx, Neuron.tsx, Journey.tsx에서 문의 네 건의 첫 분류와 가설, 메모장 개발 과제, 재도전, 전후 판정, 결제 알림 검증을 연결했다. 기존 neuron.py 해설과 수동 진행을 유지했다. 재도전 직전 메모장 설정은 별도 보관한다. 새로고침하면 기록은 사라진다. Theory.tsx, Principles.tsx, FieldNote.tsx, roadmapData.ts와 커리큘럼을 갱신했다. 후속 행렬 실습에서 이 기록을 사용한다.

검증 완료 · npm run build, npm run lint, 빌드 미리보기에서 npm run test:journey(1360·375·760px, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), node tests/neuron.mjs 통과. 320px에서 첫 전략과 재도전 16개 조합의 채점과 가로 넘침도 별도 확인했다.

## 모델 평가 개편 · 2026-12-28

[추천 모델 선택부터 시작](http://127.0.0.1:5183/#lab/evaluation) · [화면과 비교 기준](../04-design/practice.md) · 2026-12-28 사용자 리뷰 완료. 이후 뉴런 개편 착수 승인을 받았다.

src/journey/Assessment.tsx, Evaluation.tsx와 Journey.tsx에 첫 모델 선택, 가설, 검증 후 재도전, 메모별 비교와 회귀 테스트 이름 판정을 연결했다. ReleasePractice.tsx의 실행 기록 계산을 releaseData.ts로 분리해 샘플링에서 고른 문구를 같은 기준으로 다시 확인한다. 세 학습 메뉴, roadmapData.ts와 커리큘럼을 갱신했다. 새로고침하면 기록을 초기화한다.

검증 완료 · npm run build, npm run lint, 빌드 미리보기에서 npm run test:journey(1360·375·760px, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), tests/prologue.mjs, tests/bigram.mjs, tests/trigram.mjs, tests/sampling.mjs, tests/evaluation.mjs 통과. 직접 입력, 이전 기록 없는 진입, 첫 전략과 재도전 전략의 독립 선택, 메모별 채점, 평가 기록 초기화 후 샘플링 기록 유지 확인.

## 샘플링 개편 · 2026-12-28

[릴리스 노트부터 플레이](http://127.0.0.1:5183/#lab/sampling) · [화면과 비교 기준](../04-design/practice.md) · 2026-12-28 사용자 리뷰 완료. 다음 실습 모델 평가 적용을 요청받았다.

src/journey/ReleasePractice.tsx와 Journey.tsx에서 릴리스 노트 첫 요청, 승인 목록 대조, 기존 메모장 생성 실험, 같은 요청 재도전, 테스트 이름 응용을 연결했다. 모델 평가 첫 화면과 마지막 화면에서 기록을 다시 연다. 새로고침 시 초기화한다. 세 학습 메뉴와 roadmapData.ts, 커리큘럼을 갱신했다. 고정 횟수보다 한 번 적게 생성하던 문제를 수정하고 tests/sampling.mjs에 여섯 전략의 생성 횟수와 예산 확인을 추가했다.

검증 완료 · npm run build, npm run lint, 빌드 미리보기에서 npm run test:journey(1360·375·760px, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), tests/prologue.mjs, tests/bigram.mjs, tests/trigram.mjs, tests/sampling.mjs 통과. 개발 서버에서도 tests/sampling.mjs 통과.

## Trigram 개편 · 2026-12-28

[배포 시점 문의부터 플레이](http://127.0.0.1:5183/#lab/trigram) · [화면과 비교 기준](../04-design/practice.md) · 2026-12-28 사용자가 Trigram 개편 리뷰 완료와 다음 실습 샘플링 적용을 요청했다.

src/journey/TimingPractice.tsx와 Journey.tsx에서 첫 시도·가설·재도전·전후 분석·새 업무를 연결했다. Trigram.tsx와 trigramFiles.ts에 backoff.py의 기존 버전과 변경 버전, 줄별 해설을 추가했다. 개발 화면은 필요할 때 불러온다. 세 학습 패널, roadmapData.ts와 커리큘럼을 갱신했다. 같은 세션의 evaluation-release에서 두 과제의 기록을 확인할 수 있다. 새로고침하면 초기화한다.

검증 완료 · npm run build, npm run lint, 빌드 미리보기에서 npm run test:journey(1360·375·760px, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), tests/prologue.mjs, tests/bigram.mjs, tests/trigram.mjs 통과. 중간 진입, 파일 버전별 해설, 추가 질문·인계, 두 기록의 독립 초기화를 확인했다.

## Bigram 개편 · 2026-12-28

[접속 문의부터 플레이](http://127.0.0.1:5183/#lab/day-one) · [화면과 비교 기준](../04-design/practice.md) · 2026-12-28 사용자 리뷰 완료. 이후 사용자가 Trigram 적용을 승인했다.

src/journey/PracticeForm.tsx에서 프롤로그와 Bigram의 선택 양식을 공유한다. Journey.tsx와 SupportPractice.tsx에서 접속 문의 기록을 유지한다. FirstPractice.tsx와 Vocabulary.tsx에 미등록 단어와 왕복 변환 예시, 전체 빈도와 조건부 빈도 비교를 추가했다. 상단 세 학습 메뉴, 커리큘럼과 roadmapData.ts의 과제를 맞췄다. 기록은 새로고침 시 초기화된다.

검증 완료 · npm run build, npm run lint, npm run test:journey(1360·375·760px, 760px axe 포함), npm run test:roadmap(1360·375·320·760px), node tests/prologue.mjs, node tests/bigram.mjs. BASE=http://127.0.0.1:5183 사용. 파일 전환 후 남던 줄 해설을 초기화하고 재검증했다.

## 프롤로그 본편 개편 · 2026-12-28

[플레이](http://127.0.0.1:5183/#lab/start) · [설계와 적용 범위](../04-design/practice.md) · 사용자 리뷰 완료. src/journey/Journey.tsx와 Mission.tsx, mission.css에서 사용자·개발자·분석을 연결했다. Prologue.tsx의 수동 토큰 추적을 유지하고 학습 메뉴 세 개와 GuideDrawer.tsx, roadmapData.ts, 커리큘럼을 갱신했다. 시도 기록은 새로고침 시 초기화한다. 2026-12-28 사용자가 본편 리뷰 완료 및 다음 실습 Bigram 적용을 요청했다.

검증 완료 · npm run build, npm run lint, npm run test:journey(375·760·1360px, 760px axe 포함), npm run test:roadmap(320·375·760·1360px), node tests/prologue.mjs(중간 진입·인계·로드맵 복귀·첨부 근거·기록 초기화). 브라우저 테스트는 BASE=http://127.0.0.1:5183에서 실행했다.

## 챕터별 진행 · D13 · D23

최신 상태는 [챕터별 사용자 리뷰 기록](../07-reviews/README.md)에서 확인한다. 누락 또는 미완료 항목이 있으면 해당 리뷰부터 요청한다. 이후 한 챕터씩 구현·검증하고 플레이 링크와 변경 사항을 전달한다. 피드백이 있으면 해당 챕터에 반영하고 재검토할 수 있게 한다. 사용자가 챕터 리뷰 완료를 확인하면 완료일과 인수인계를 갱신하고 해당 챕터 변경 사항을 커밋한 뒤 원격 브랜치에 푸시한다. 푸시 성공을 확인한 후 다음 챕터를 진행해도 되는지 사용자에게 묻고, 명시적인 승인을 받은 뒤에만 착수한다.

## 학습 목표 · D19

모델의 동작 원리를 바탕으로 실제 업무에 맞는 AI 워크플로를 직접 설계하고, 품질·토큰 소비·비용·실패 위험을 비교해 채택하거나 버릴 수 있는 개발자가 된다. 다음 설계에서는 [실무 판단 연습](../03-curriculum/workflow-practice.md)을 참고한다. 목표는 확정했고 구체적인 실습안은 제안 단계다.

## 실무 연결 · D20

[학습 목표와 커리큘럼 설계 기준](../03-curriculum/learning-goals.md)에 사용자가 밝힌 목표와 설계자의 교수·평가 기준을 분리했다. src/journey/FieldNote.tsx에서 28개 화면별 업무 사례를 제공한다. 일곱 챕터의 마지막 화면에서는 가상의 입력·출력 기록과 결과를 비교한다. D25에 따라 실무 활용은 상단 메뉴에서 제공한다.

## 현재 방향

개발자 대상의 브라우저 학습 서비스다. 현대적인 채팅 요청을 먼저 체험하고 첫 개발 과제로 넘어간다. 빈 프로젝트에서 작은 언어 모델을 만들고 모놀리식 서비스, 캐싱, 대화, 검색, 도구, 코드 모드와 대규모 플랫폼까지 같은 프로젝트를 발전시킨다. 수학과 하드웨어는 필요할 때 파고든다.

실행 방식은 **정답 코드와 사전 구성된 실행 화면을 보여주는 브라우저 단독 방식**이다. 실제 실행이 필요하다는 과거 제안은 폐기했다. 회사 운영 게임이나 코딩 시험을 설계하지 않는다.

## 저장소 현황

- src/main.tsx → src/Root.tsx에서 해시를 구분한다. 기본 경로와 #lab/start가 프롤로그, #lab/predict가 첫 예측 화면이다. src/App.tsx는 #home 및 기존 챕터와 용어 사전을 담당한다.
- src/journey/Journey.tsx에서 화면을 전환하고 Prologue.tsx에서 출근길 대화, 토큰 선택, 4단계 예측과 세 답변 경로 비교를 제공한다. 기존 #lab/report와 #lab/trace 경로를 유지했다. FirstPractice.tsx는 예측, 가상 편집기와 터미널, 고객용 메모장, 데이터 변경과 문맥 비교를 담당한다.
- Steps.tsx는 D21에 따라 프롤로그와 두 실습의 수동 단계 이동을 제공한다. 예시 입력, 4줄과 6줄 데이터은 교육용 가정이다.
- [화면별 대본](../04-design/first-run.md)과 [초기 클릭 시안](../04-design/first-run.html)은 기획 참고 자료다. 실제 앱에서 검토용 화면 선택기는 제외했다.
- 프롤로그에서는 실제 모델이나 무작위 샘플링을 실행하지 않는다. 첫 토큰은 사람이 고르고 이후는 예시 분포의 최댓값을 따른다. 첫 개발 과제(#lab/day-one)부터 DayOne.tsx의 개발 환경에서 corpus.txt를 불러온다.
- 원리 참고서는 Principles.tsx에서 현재 화면별로 제공한다. 기존 #home과 챕터·진도는 개편 기간에만 유지하며 서비스 완성 후 이전 페이지 사용을 종료한다. 실습 상태는 같은 실습을 탐색하는 동안 유지하고 새로고침하거나 기존 사이트로 떠나면 초기화된다. 신규 진도 영구 저장은 미정이다.

## 고객 메모장

CompletionMemo.tsx는 현재 실습의 예문에서 마지막 한 토큰(Bigram) 또는 두 토큰(Trigram)을 찾아 다음 단어별 상대 빈도를 표시한다. 예시 코드와 터미널은 첫 예측을 설명하고 메모장에서는 선택 후 같은 방법을 반복한다. 개발자 화면에는 전체 후보를 남기고 고객 화면에는 최고 확률의 후보만 보여준다. 같은 문맥의 등장 횟수로 공동 1위를 판단해 반올림 오차를 피한다. 예문의 끝 토큰을 선택하면 완료 표시가 나오며 한 단어씩 되돌릴 수 있다.

## 과제 목표 유지

Journey.tsx에서 Bigram과 Trigram의 과제명과 진행 단계를 상단에 고정한다. 새 과제의 화면을 추가할 때에도 단계별 작업과 고객이 기대하는 동작을 연결하는 설명을 작성한다.

## 실습 파일 해설

D16에 따라 corpus.txt와 bigram.py에 파일 역할과 줄별 해설을 제공한다. 후속 실습도 [파일 설명과 줄별 해설](../05-implementation/README.md)을 따른다. 실제 앱은 SourceFile.tsx와 bigramFiles.ts를 사용한다.

## 두 번째 실습 · Trigram

- 화면의 02는 두 번째 개발 과제 번호다. 커리큘럼상 시즌 01의 01.04에서 문맥 길이와 희소성을 다룬다.
- src/journey/Trigram.tsx와 trigramFiles.ts에 구현했다. #lab/trigram → #lab/trigram-code → #lab/trigram-compare → #lab/unseen 순서다. 화면별 참고서와 공통 단계 이동·파일 해설을 제공한다.
- 이전 corpus.txt에는 시간 토큰이 없어 이번 비교는 양쪽 모두 history.txt 8줄로 통일했다. ‘나는’ 뒤의 사과는 5/8, ‘어제 나는’ 뒤는 4/4, ‘오늘 나는’ 뒤는 1/4이다. ‘내일 나는’은 관측이 없어서 Bigram으로 전환하는 예시다.
- 마지막 화면에서 관측 부족을 선택하고 백오프를 켜면 과제 완료가 표시된다. 이 표시는 사용자 리뷰 완료와 별개다.

## 세 번째 실습 · 샘플링

시즌 01의 01.05를 개발 과제 03으로 구현했다. #lab/sampling → #lab/sampling-code → #lab/sampling-compare → #lab/sampling-budget 순서로 이동한다. 첫 두 실습에서 구현한 1위 단어 추천과 별도로 ‘문장 초안 만들기’에 적용하는 규칙이다.

- src/journey/Sampling.tsx와 samplingData.ts에서 기존 history.txt를 공유한다. 준비한 난수 네 쌍을 사용한다. 별도 모델 호출, Python 실행, 실시간 난수 생성은 없다.
- sample.py의 각 행을 선택하면 동작과 예시가 열린다. 코드와 토큰은 수동 이동한다. 두 가지 생성 규칙을 비교할 때 Greedy 동률은 파일 첫 후보를 고른다.
- 초안 비교에서 예시를 바꾸면 생성 0토큰으로 초기화돼 결과가 같아 보였다. Sampling.tsx에서 진입 및 예시 선택 시 완성본을 보여주고 ‘처음부터 보기’로 수동 이동을 시작하게 했다. tests/journey.mjs에서 네 예시의 즉시 결과와 단계별 결과를 모두 검사한다.
- 마지막 화면은 출력 4토큰 안에서 서로 다른 초안 2개를 만들고 중복될 때 중단하는 규칙을 정하는 실습이다. 입력과 출력은 공백으로 센 교육용 수치다.

## 네 번째 실습 · 모델 평가

사용자가 01.06 진행을 승인했다. D24에 따라 이전 작업 c31f2b7을 main에 통합해 origin/main과 일치함을 확인했다. 이후 작업은 main에서 진행한다.

- #lab/evaluation → #lab/evaluation-code → #lab/evaluation-compare → #lab/evaluation-release 순서다. src/journey/Evaluation.tsx, evaluationData.ts, evaluation.css에 구현하고 routes.ts, Journey.tsx, Principles.tsx, FieldNote.tsx와 tests/journey.mjs에 연결했다.
- history.txt 8건으로 만든 두 모델을 고정한다. 학습 중 ‘오늘 나는’ 4건과 이후 가상 메모 4건의 세 번째 토큰만 채점한다. 검증 PPL은 Bigram 1.82, Trigram 3.04다. 전체 문장이나 다른 고객에 대한 결과로 일반화하지 않는다.
- evaluate.py와 valid.txt는 해설용 가상 파일이다. 입력 분리 실험에서 검증 정답을 섞어도 이후 단계는 분리된 원본으로 진행한다.
- 사용자 피드백에 따라 일반화와 데이터 누수, 로그 손실, 교차 엔트로피와 PPL, 과적합 판단의 한계를 본문과 참고서에 보완했다. 평가 코드 단계의 49%·25%·1% 비교는 손실을 설명하기 위한 가정이며 코드와 검증은 기존 확률표를 유지한다. 점수 비교는 학습에서 시작해 검증으로 전환한다.
- 긴 설명과 손실 비교는 상단 ‘이론 학습’ 패널로 옮겼다.

## 다섯 번째 실습 · 뉴런

사용자가 시즌 02 첫 실습 진행을 승인했다. 과제 05는 커리큘럼 02.01에 해당한다. #lab/neuron → #lab/neuron-code → #lab/neuron-weights → #lab/neuron-check 순서다.

- src/journey/Neuron.tsx, neuronData.ts, neuron.css에 입력 선택, 가상 neuron.py 12행 해설, 점수 조절과 네 가지 조건 검사를 구현했다. Journey.tsx와 routes.ts, 공통 학습 메뉴 세 파일, tests/journey.mjs를 갱신했다.
- 이번 실습에서 정한 가상 조건은 오늘 여부와 직전 사과 선택 여부다. 입력은 각각 0 또는 1이다. 초기 가중치 2, −1과 편향 −1은 직접 정한 예시다. 출력이 음수면 사과, 양수면 바나나, 0이면 두 후보를 모두 추천한다. 점수는 확률이 아니다.
- 뉴런의 출력과 추천 규칙을 구분한다. 이전 Trigram의 과거 기록과 비교하지만 실제 학습을 수행하지 않는다. 마지막 네 조건은 기능 요구사항으로, 검증 데이터나 실측 고객 선호를 뜻하지 않는다.

추가 피드백을 반영해 Neuron.tsx에서 첫 단계 이론 학습으로 안내한다. Theory.tsx는 뉴런의 정의와 메모장 추천 규칙의 차이를 설명하고 실습과 독립적으로 직전 선택을 바꿔 점수를 비교한다. Principles.tsx의 네 단계에서 ‘뉴런이란?’을 제공한다. tests/journey.mjs에서 설명과 패널 복귀 후 입력 유지를 검사한다.

## 여섯 번째 실습 · 벡터와 행렬

사용자가 시즌 02의 02.02 진행을 승인했다. #lab/matrix → #lab/matrix-rows → #lab/matrix-code → #lab/matrix-parallel 순서다.

- src/journey/Matrix.tsx, matrixData.ts, matrix.css에서 두 입력으로 세 점수를 계산한다. 뉴런 실습의 초기 점수 z를 기준으로 사과는 −z, 바나나는 z, 새 후보 귤은 별도 가중치를 쓴다. 직전 선택은 이전처럼 사과 또는 바나나로 한정했다. 입력과 귤 가중치 변경이 가상 matrix.py의 14행 해설과 고객 추천에 반영된다.
- Journey.tsx, routes.ts, Theory.tsx, Principles.tsx, FieldNote.tsx에 경로와 단계 설명을 추가했다. 학습 메뉴 세 파일은 별도 청크로 로드한다. tests/journey.mjs에서 한 행씩 계산한 값과 행렬 곱 결과, 공동 추천, 키보드 줄 해설, 입력 변경, 병렬 처리 선택을 검사한다.
- CPU와 GPU의 준비 시간과 동시 처리량은 교육용 가정이다. 준비 시간 1칸과 8칸, 한 칸당 2개와 16개로 두고 메모 1건과 32건을 비교한다. 장비 성능을 실측하거나 실제 Python을 실행하지 않는다.

## 공통 학습 메뉴 · D25

사용자가 기존·신규 챕터 전체에 세 패널을 적용하기로 확정했다. Journey.tsx와 GuideDrawer.tsx의 공통 메뉴에서 28개 화면별 Theory.tsx, Principles.tsx, FieldNote.tsx 내용을 제공한다. 각 파일은 routes.ts의 모든 경로를 타입으로 검사한다. 새 화면도 같은 순서로 작성하고 tests/journey.mjs의 패널 검증 대상에 포함한다. 기존 리뷰 완료 이력은 보존한다.

## 통합 과정 재설계 · D26

2026-12-28 여섯 번째 실습을 b656cba로 main에 푸시한 후 사용자가 전체 과정의 재설계를 요청했다. 모델 개발, 성장에 따른 구조 선택, AI 활용을 함께 제공하는 방향은 확정했다. [6부 18장 구성](../03-curriculum/README.md)과 [기존 76개 항목 대응표](../03-curriculum/coverage.md)를 마련했다. [설계 선택 대본](../03-curriculum/decision-labs.md)의 수치와 상황은 교육용 예시다. 기존 12개 시즌 원문은 curriculum-v1.md에 보존했다.

이전 실습 05의 완료값과 06의 초기값이 다를 수 있고, 현재 과일 점수는 아직 전체 어휘의 확률이 아니다. 다음 구현 후보는 이 차이를 확인하고 활성화 함수에서 실제 토큰 입력과 다음 단어 예측으로 이어가는 과정이다. 앱 경로·실습 번호·리뷰 이력은 바꾸지 않았다. 다음 앱 구현은 사용자 확인 후 진행한다.

## 최상위 교육 설계 원칙 · D27

2026-12-28 사용자가 AI를 직접 만드는 경험을 실제 AI 활용 판단으로 연결하는 방향을 확정했다. 6부 18장에 개발 전 첫 시도, 내부 구현, 같은 업무 재도전, 전후 분석과 낯선 업무 응용을 배치했다. [공통 진행 기준과 기존 실습 보완 계획](../03-curriculum/playbook.md)을 읽는다. 기획 허브, 제품 목표, 결정 기록, 커리큘럼, 디자인·구현 기준, AGENTS.md에 반영했다.

이번 변경은 문서에 한정된다. 기존 28개 화면의 보조 패널을 독립 활용 실습 구현으로 집계하지 않는다. 구현 제안은 프롤로그 출근길 요청을 첫 비교 사례로 삼아 출처 판단을 재검증하고 18장에서 다시 여는 것이다. 새 개발 과제와 기존 실습 개편 중 어느 쪽도 아직 착수하지 않았다.

## 기술별 구현과 활용 · D28

2026-12-28 사용자가 모든 핵심 기술을 직접 구현하고 사용자로서 활용하는 원칙을 확정했다. [기술별 실습표](../03-curriculum/implementation-practice.md)에 기존 76개 항목과 추가 10개 주제의 구현·활용 예시를 정리했다. 18장과 로드맵 시안의 내부 구현·재도전을 동기화했다. 이후 한 장에 여러 기술이 들어갈 때 각각 두 관점의 실습이 있는지 확인한다. 문서와 독립 시안만 갱신했고 기존 앱 실습과 리뷰 상태는 유지했다.

## 전체 개발 로드맵 · D29 앱 리뷰 완료

2026-12-28 시안을 실제 앱에 적용했다. [로드맵](http://127.0.0.1:5183/#lab/roadmap/04) 또는 [실습 06](http://127.0.0.1:5183/#lab/matrix-rows) 상단에서 연다. src/Root.tsx에서 기존 실습을 유지하고 src/journey/Roadmap.tsx, roadmapData.ts, roadmap.css를 필요할 때 로드한다. Journey.tsx와 journey.css에 진입점을 제공하며 routes.ts에서 28개 화면을 실습 7개와 커리큘럼 장에 연결한다. package.json과 tests/roadmap.mjs에 전용 검증을 추가했다.

2026-12-28 사용자가 로드맵 리뷰 완료를 확인했다. 개발 서버와 빌드 미리보기에서 npm run test:roadmap이 320·375·760·1360px로 통과했고 28개 화면의 진입과 복귀를 확인했다. 6부 18장과 AI 활용 과제 90개는 탐색할 수 있다. 실행 가능한 대상은 프롤로그와 기존 6개 실습이다. 미구현 과제의 본문 실습과 진도 영구 저장은 추가하지 않았다. [경로와 동작](../04-design/roadmap.md)을 참고한다.

## 검증과 남은 작업

npm run build, npm run lint, 개발 서버를 대상으로 한 npm run test:journey를 통과했다. Chromium 1360px, 375px, 760px에서 핵심 흐름을 확인했다. 760px에서는 동작 줄이기와 axe 자동 검사도 포함한다.

2026-12-28 다섯 번째 실습의 최초 리뷰 완료 후 뉴런의 정의에 대한 추가 피드백이 있었다. 정의와 예시 보완 후 같은 날 재리뷰를 완료했다. Journey.tsx에서 참고서를 별도 파일로 불러오도록 변경한 뒤 빌드 결과에서 24개 화면의 참고서 열기와 복귀를 세 화면 너비로 확인했다. 02.02 벡터와 행렬까지 사용자 리뷰가 완료됐다. 다음 실습 후보 02.03 활성화 함수와 MLP는 사용자 승인 후 진행한다.

## 작업을 마칠 때

완료한 일, 실제 변경한 경로, 검증 결과, 미해결 사항, 다음에 이어갈 지점을 갱신한다. 새 사용자 결정이 있으면 [결정 기록](../02-decisions/README.md)에도 반영한다.
