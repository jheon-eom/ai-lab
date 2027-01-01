# 29장 · 어떤 통제를 어디에 둘까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/guardrails/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/guardrails) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/guardrails)

7부 · [원고](../../../src/course/lessons/part7.ts) · 장 ID `guardrails`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/guardrails/start)에서 먼저 확인할 질문은 “지침을 어겨도 실행 전에 멈출 수 있을까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 지침, Hooks, 권한과 실행 환경
- **첫 질문** — 문체 안내, 훅 검사, 실행 권한 차단을 어떤 실패 위험에 각각 적용할지 판단할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/guardrails/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/guardrails/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/guardrails/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/guardrails/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “변경 사항을 검토만 해 줘. 배포는 승인하지 않았어.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “승인 없는 실행을 실제로 멈춘 곳은?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 메일 초안의 존댓말이 틀리는 일과 초안이 바로 발송되는 일을 어떻게 다르게 막을까요?

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
