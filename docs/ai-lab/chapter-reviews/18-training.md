# 18장 · 모델은 어떻게 지시를 따르게 될까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/training/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/training) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/training)

5부 · [원고](../../../src/course/lessons/part5.ts) · 장 ID `training`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/training/start)에서 먼저 확인할 질문은 “형식 검사가 놓친 10원을 어디서 잡을까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 미세 조정, 선호 학습, 강화학습
- **첫 질문** — JSON 형식 검사를 통과한 합계가 틀렸을 때, 독립 검증이 어떤 신호를 더 주는지 설명할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/training/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/training/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/training/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/training/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “120원과 80원의 합계를 total 필드가 있는 JSON으로 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “210을 통과시킨 검사는 무엇이었을까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 할인 함수가 포매터를 통과했지만 경계에서 1원이 어긋납니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
