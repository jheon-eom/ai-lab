# 02장 · 같은 질문에 왜 답이 달라질까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/sampling/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/sampling) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/sampling)

1부 · [원고](../../../src/course/lessons/part1.ts) · 장 ID `sampling`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/sampling/start)에서 먼저 확인할 질문은 “세 번째로 뽑을까요, 실패한 시점을 알려 줄까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 로짓, Softmax, 샘플링
- **첫 질문** — 티켓 분류가 흔들릴 때 다시 뽑을지, 분류 기준을 보충할지 구분할 단서가 충분한가요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/sampling/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/sampling/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/sampling/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/sampling/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 ““로그인 버튼을 누르면 화면이 멈춰요.” 인증 팀과 화면 팀 중 어디로 보낼까?” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “답이 달라진 것과 근거가 생긴 것은 어떻게 다를까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 결제 테스트가 열 번 중 한 번 실패합니다. 아홉 번은 성공했지만 어느 입력에서 실패했는지 기록이 없습니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
