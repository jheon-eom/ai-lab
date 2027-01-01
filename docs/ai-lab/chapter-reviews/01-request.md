# 01장 · Claude에게 요청하면 무슨 일이 일어날까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/request/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/request) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/request)

1부 · [원고](../../../src/course/lessons/part1.ts) · 장 ID `request`

## 다음 세션 메모

1회차 재확인 대기. 로컬 도입부에서 문단과 채팅 말풍선이 읽기 편한지 확인한다. 3절 시각화도 재확인 전이다.

## 이번 장에서 함께 볼 점

- **원리** — 입력 조립, 토큰화, 생성, 도구 결과 재입력
- **첫 질문** — 401 오류 사례를 읽고 나니, 언제 코드 한 줄을 직접 붙이고 언제 저장소 검색을 맡길지 판단하는 데 어떤 설명이 더 필요하셨나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/request/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/request/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/request/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/request/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 1회차 · 2027-01-01

- **검토 대상** — 로컬 d7ea27c의 401 사례와 비교 실험. 공개 배포 기준 6cf7d52와 원고가 같다.
- **에이전트 관찰** — 질문만 하면 토큰 만료를 추측한다. 코드 첨부와 검색은 같은 조건을 찾지만 검색 결과를 다시 입력하는 과정에서 토큰이 늘어난다.
- **사용자 피드백** — 토큰화부터 도구 호출까지 과정을 더 자세히 설명해 달라고 요청했다.
- **보강 전후** — 토큰 분할과 다음 토큰 예측을 짧게 설명하던 3절에 토큰 번호, 벡터, 문맥, 확률, 도구 요청과 결과의 차이를 추가했다. part1.ts와 Reader.tsx에서 본문과 참고서가 설명을 공유하고 navigation.ts에서 검색하도록 했다. 토큰 분할은 예시이며 [공식 문서](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)의 클라이언트 도구 흐름을 적용했다.
- **검증과 남은 일** — [기술 검증](../reviews.md) 통과. 로컬만 반영했으며 사용자 재확인과 리뷰 종료 판단은 아직 남아 있다.

### 1회차 추가 보강 · 2027-01-01

- **사용자 요청** — 토큰 변환 예시, 확률 그래프, 도구 호출 JSON을 단계별로 시각화한다.
- **변경 전후** — 72da7cb의 설명 문단 사이에 RequestTrace.tsx로 토큰과 벡터의 대응, 검색어 세 위치별 후보 확률, 같은 ID로 연결된 요청과 결과를 넣었다. 그래프는 검색어를 생성하는 시점의 가상 확률이다.
- **재확인** — 로컬 본문과 참고서에서 확인 가능하다. 공개 배포와 사용자 완료 판단은 남아 있다.

### 1회차 도입부 보강 · 2027-01-01

- **사용자 피드백** — 문제를 해결하려는 개발자가 Claude에 프롬프트를 입력하는 장면이 있으면 학습자가 더 몰입할 수 있겠다고 제안했다.
- **보강 전후** — 질문 주체가 생략된 한 문단을 고객 문의, 결제팀 개발자의 로그 확인과 첫 프롬프트, Claude의 추정, 근거가 필요한 이유, 후속 요청으로 나눴다. 가상 사례의 제목과 401 조건을 찾는 목표는 유지했다.
- **반영 범위** — part1.ts와 Reader.tsx에서 본문과 실험실에 반영했다. [로컬 도입부](http://127.0.0.1:5186/#course/chapter/request/start) 사용자 재확인 대기. 미배포.

### 1회차 채팅 시각화 · 2027-01-01

- **사용자 피드백** — 첨부 화면에서 첫 프롬프트가 설명문 끝에 붙어 읽기 어렵다. 개발자와 Claude 대화를 채팅처럼 보여 주고 질문을 들여쓴다.
- **변경 전후** — ddd5c2c에서 이어져 있던 고객 발언과 설명을 나눴다. 첫 질문과 후속 질문은 오른쪽 민트색 말풍선, 답변은 왼쪽 회색 말풍선으로 분리하고 각각 화자를 표시했다.
- **범위** — part1.ts와 types.ts에 대화 자료를 구분하고 Reader.tsx와 reader.css에서 본문과 실험실에 적용했다. navigation.ts에 대화 검색을 유지했다. 로컬 반영, 미배포, 사용자 재확인 대기.
