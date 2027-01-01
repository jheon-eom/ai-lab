# 17장 · 모델마다 왜 능력이 다를까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/models/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/models) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/models)

5부 · [원고](../../../src/course/lessons/part5.ts) · 장 ID `models`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/models/start)에서 먼저 확인할 질문은 “업무 비중에 따라 순위가 바뀔까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 구조, 규모, 데이터와 사전 학습
- **첫 질문** — 업무 비중에 따라 모델 선택이 달라지는 이유와 평균으로 상쇄할 수 없는 오류를 구분할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/models/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/models/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/models/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/models/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “번역 열 건 중 A는 아홉 건, B는 여덟 건을 통과했어. A로 통일할까?” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “번역 한 건과 놓친 결제 버그 한 건의 무게”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> SQL 열 건이 모두 실행됐지만 한 쿼리가 다른 고객의 행을 반환했습니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
