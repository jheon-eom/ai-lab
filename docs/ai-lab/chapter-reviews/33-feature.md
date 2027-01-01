# 33장 · 신규 기능 개발

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/feature/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/feature) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/feature)

8부 · [원고](../../../src/course/lessons/part8.ts) · 장 ID `feature`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/feature/start)에서 먼저 확인할 질문은 “어떤 두 행을 기대 결과로 고정할까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 명세, 계획, 구현, 회귀 검증
- **첫 질문** — CSV 내보내기 계약에서 권한, 시간대와 전체 페이지 범위를 어떤 예시로 고정할지 이해되나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/feature/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/feature/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/feature/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/feature/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “주문 목록을 CSV로 내려받게 해 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “파일 생성과 올바른 주문 내보내기의 차이”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 같은 조건으로 PDF도 내려받아야 합니다. CSV 검사만 다시 쓰면 될까요?

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
