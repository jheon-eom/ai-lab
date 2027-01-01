# 09장 · 컨텍스트에는 무엇이 들어갈까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/window/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/window) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/window)

3부 · [원고](../../../src/course/lessons/part3.ts) · 장 ID `window`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/window/start)에서 먼저 확인할 질문은 “답변 공간을 남기면서 어떤 로그를 보존할까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 시스템 지시, 대화, 도구 결과, 출력 여유
- **첫 질문** — 짧은 대화에도 로그가 쌓이면 답변 공간이 얼마나 남는지 직접 계산할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/window/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/window/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/window/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/window/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “오늘 발생한 결제 실패를 조사해 줘. 수정안과 테스트도 필요해.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “로그를 한 줄까지 줄여도 될까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> CSV가 너무 커서 한 번에 읽을 수 없습니다. 실패한 한 행만 보면 정상 형식을 알 수 있을까요?

본문과 계산기에서 검색 결과 예산을 4,000에서 5,000토큰으로, 예산 초과량을 2,500에서 1,500토큰으로 정정했다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
