# 13장 · 토큰은 어디에서 소비될까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/tokens/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/tokens) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/tokens)

4부 · [원고](../../../src/course/lessons/part4.ts) · 장 ID `tokens`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/tokens/start)에서 먼저 확인할 질문은 “답변을 줄일까요, 다시 읽는 파일을 줄일까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 입력·출력·추론·도구 호출별 집계
- **첫 질문** — 마지막 답변이 짧은데도 누적 처리량이 큰 이유를 호출별 기록에서 찾을 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/tokens/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/tokens/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/tokens/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/tokens/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “운영 설정이 있는 파일과 줄 번호만 알려 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “답변을 절반으로 줄이면 총량도 절반이 될까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 자동 분류를 120번 호출해 100건을 승인했습니다. 총비용이 240점이면 승인 한 건에 얼마가 들었을까요? 승인된 100건으로 나누면 한 건당 2.4점입니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
