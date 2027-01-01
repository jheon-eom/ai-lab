# 30장 · 하네스는 얼마나 두꺼워야 할까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/harness/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/harness) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/harness)

7부 · [원고](../../../src/course/lessons/part7.ts) · 장 ID `harness`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/harness/start)에서 먼저 확인할 질문은 “모델과 검사 중 무엇이 차이를 만들었을까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 지시 간섭, 오래된 메모리, 검증 비용
- **첫 질문** — 같은 모델 안에서 규칙을 하나씩 뺀 결과와, 모델 자체를 바꾼 효과를 구분할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/harness/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/harness/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/harness/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/harness/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “한 곳을 고치는데 왜 경로를 계속 확인해?” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “두 모델에서 같은 규칙을 빼도 될까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 테스트 명령을 바꿨는데도 예전 명령이 계속 추천됩니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
