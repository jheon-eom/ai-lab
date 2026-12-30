# Vibe Coding Lab 작업 안내 · D42

새 세션은 [기획 허브](docs/ai-company/README.md) → [결정 기록](docs/ai-company/02-decisions/README.md) → [인수인계](docs/ai-company/06-handoff/README.md) 순서로 읽는다. 그다음 [새 과정 문서](docs/ai-lab/README.md)에서 작업에 필요한 명세를 연다.

## D42 · Vibe Coding Lab

공개 주소는 https://vibecoding-lab.pages.dev/ 이다. D34의 금지 대상은 이전 사이트들이다. 새 배포 요청 시 npm run build:pages로 새 과정만 빌드하고 dist/pages를 vibecoding-lab 프로젝트에 직접 업로드한다. [배포 절차](docs/ai-lab/implementation.md)를 참고한다. 기존 원격 main 자동 배포는 사용하지 않는다.

## D34 · 기존 배포 사이트 사용 금지

- 사용자의 명시적 지시로 기존 배포 사이트는 앞으로 절대 사용하지 않는다. 접속·검증·링크 안내·재배포 모두 금지한다. 구버전 기록 속 배포 지시와 주소는 무효다.
- 로컬에서 개발·검증하고 main에 커밋한다. 기존 사이트의 자동 배포 연결이 해제된 사실을 확인하기 전까지 자동 배포를 유발하는 푸시를 하지 않는다. 기존 푸시 지침보다 이 결정이 우선한다. 기존 사이트 삭제는 요청받지 않았다.

## 버전 경계

- D33 확정 당시의 **모든 앱 구현·배포 화면·테스트·리뷰는 구버전**이다. 이후 새 과정으로 구현한 범위는 인수인계와 새 검증 기록에서 확인한다. 저장소에서 실행된다는 사실만으로 새 과정의 완료 여부를 판단하지 않는다.
- 새 기준은 **실무 판단 중심 8부 35장**이다. 구버전 6부 18장과 선택 실습 32개는 참고 자료다. 같은 번호끼리 연결하지 않는다. 기존 #book, #lab, #home, 로드맵, lessons 배열과 테스트를 새 과정의 요구사항으로 사용하지 않는다.
- D33 이전 문서의 다음 작업, 자동 진행 지시, 창업 이야기, 실습별 패널·파일 해설 의무는 새 구현에 적용하지 않는다. 이전 자료를 재사용할 때는 새 학습 목표와 출처를 검토한다. 구버전 분류 자체는 삭제나 배포 전환을 승인하지 않는다.

## 공통 디자인 시스템 · D39

- [DESIGN.md](DESIGN.md)와 [제품 기준](PRODUCT.md)을 읽고 src/course/system.css, Header.tsx, Controls.tsx와 navigation.ts를 우선 사용한다. 구버전 전역 CSS나 그 전용 폰트를 src/main.tsx와 index.html에 다시 연결하지 않는다.
- 새 본문은 고유 경로와 검색할 문단, 읽기 위치 저장 범위를 등록한다. 미리보기와 이어 읽기를 구분한다. npm run test:course-system으로 공통 탐색, 저장 차단, 복귀와 스타일 격리를 확인한다.

## 전체 본문 · D41

- 01~35장 모두 정식 본문과 참고서, 실험실을 제공한다. 23장의 기존 전용 구현과 링크를 유지한다. 다른 장은 src/course/lessons/part1.ts~part8.ts의 자료와 Reader.tsx를 사용한다. [현재 구현](docs/ai-lab/implementation.md)을 참고한다.
- 장을 변경하면 npm run test:chapters로 확인한다. npm run test:sequence는 첫 장부터 마지막 장까지 이동하고 계산기와 최종 문서 저장을 검증한다. 자동 검증과 사용자 리뷰를 구분한다.

## 새 과정 작업 기준

- [커리큘럼](docs/ai-lab/curriculum.md)과 [학습 설계](docs/ai-lab/learning.md)를 읽는다. 실제 업무에서 시작해 원리와 교육용 구현을 설명하고, 선택이 뒤집히는 조건을 비교한다. 품질·비용·시간·신뢰성을 함께 평가한다.
- [화면 설계](docs/ai-lab/design.md)의 읽기 중심 흐름과 Vibe Coding Lab의 어두운 배경·민트색 강조를 유지한다. 실험, 입력, 설치 없이 끝까지 읽을 수 있게 한다.
- Claude의 제품 동작은 공식 문서에서 확인한다. 실측, 교육용 가정, 검증할 가설을 구분한다. 비공개 구현을 사실처럼 쓰지 않는다.
- [구현 계획](docs/ai-lab/implementation.md)의 제안과 사용자 확정을 구분한다. 현재 요청 범위 안에서 진행한다. 새 결정은 결정 기록, 진척과 다음 작업은 인수인계, 자체 검증과 사용자 리뷰는 [새 검증 기록](docs/ai-lab/reviews.md)에 구분해 남긴다.
