# 24장 · 여러 에이전트가 어떻게 협업할까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/parallel/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/parallel) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/parallel)

6부 · [원고](../../../src/course/lessons/part6.ts) · 장 ID `parallel`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/parallel/start)에서 먼저 확인할 질문은 “먼저 한 사람이 끝내야 할 일은 무엇일까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 의존성, 병렬화, 충돌과 병합
- **첫 질문** — 공통 타입 변경과 서비스별 변경을 나눌 때 충돌 해결 시간이 병렬화 이득을 언제 없애나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/parallel/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/parallel/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/parallel/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/parallel/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “네 서비스를 동시에 수정해 줘. 각자 테스트도 실행해 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “병합까지 끝난 시각으로 비교하기”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 여러 팀이 문서에서 고객을 회원으로 바꾸려 합니다. 비회원 고객이라는 표현도 바꿔야 할까요?

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
