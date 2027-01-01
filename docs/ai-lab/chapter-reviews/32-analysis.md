# 32장 · 대규모 코드베이스 분석

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/analysis/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/analysis) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/analysis)

8부 · [원고](../../../src/course/lessons/part8.ts) · 장 ID `analysis`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/analysis/start)에서 먼저 확인할 질문은 “1,230센트가 어디에서 처음 잘못 표시될까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 탐색 범위, 위임, 요약, 출처
- **첫 질문** — 정산 오류 보고서만 읽은 동료가 같은 주문과 단위를 따라가며 재현할 수 있을까요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/analysis/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/analysis/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/analysis/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/analysis/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “결제 내역은 맞는데 정산 화면만 금액이 커. 어디가 문제야?” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “동료가 같은 오류를 다시 볼 수 있는 보고서는?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 같은 알림이 두 번 왔습니다. 이벤트 생성이 두 번인지 발송을 재시도한 것인지 구분해야 합니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
