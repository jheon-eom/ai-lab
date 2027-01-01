# 27장 · 언제 반복 실행을 맡길까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/loop/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/loop) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/loop)

7부 · [원고](../../../src/course/lessons/part7.ts) · 장 ID `loop`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/loop/start)에서 먼저 확인할 질문은 “상태가 그대로일 때도 모델을 부를까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 상태 관찰, 일정, 목표, 종료 조건
- **첫 질문** — 외부 CI 상태를 기다릴 때와 수정 작업을 반복할 때 각각 어떤 신호로 멈춰야 하는지 분명한가요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/loop/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/loop/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/loop/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/loop/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “테스트가 끝났는지 확인해 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “세 번 기다리는 동안 분석은 몇 번 필요할까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 오늘 오후까지 도착해야 할 외부 파일이 아직 없습니다. 도착 확인과 내용 검토를 함께 돌릴까요?

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
