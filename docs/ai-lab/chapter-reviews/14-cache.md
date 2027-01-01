# 14장 · KV Cache와 Prompt Caching은 어떻게 다를까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/cache/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/cache) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/cache)

4부 · [원고](../../../src/course/lessons/part4.ts) · 장 ID `cache`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/cache/start)에서 먼저 확인할 질문은 “정책을 다시 읽는 일과 답변 복사는 어떻게 다를까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 생성 중 연산 재사용과 요청 간 공통 접두사
- **첫 질문** — KV 캐시와 프롬프트 캐시, 완료 답변 복사를 구분하고 재사용한 입력이 차지하는 공간을 설명할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/cache/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/cache/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/cache/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/cache/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “두 번째 고객은 첫 고객과 구매일이 달라. 앞 답변을 그대로 보내도 될까?” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “같은 정책을 써도 고객별 답이 달라져야 하는 이유”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 같은 문서로 열 가지 질문에 답하는 사이 정책이 개정됐습니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
