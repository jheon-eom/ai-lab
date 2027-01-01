# 07장 · 어디까지 자세히 설명할까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/constraints/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/constraints) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/constraints)

2부 · [원고](../../../src/course/lessons/part2.ts) · 장 ID `constraints`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/constraints/start)에서 먼저 확인할 질문은 “알림에 남길 정보와 원문을 둘 곳을 나눈다면?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 정보 밀도, 모호성, 지시 충돌
- **첫 질문** — 430자 원문과 80자 알림의 충돌을 풀 때, 원문을 보존하면서 전달 위치를 나누는 이유가 이해되나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/constraints/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/constraints/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/constraints/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/constraints/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “이 430자 로그를 빠짐없이 담아 줘. 알림은 한 줄에 80자까지야.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “80자 제한과 원문 보존을 모두 지킨 방법”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> PR 제목은 한 줄이고 검토자는 재현 로그까지 필요합니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
