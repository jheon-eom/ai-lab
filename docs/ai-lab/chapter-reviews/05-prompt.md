# 05장 · 좋은 프롬프트는 무엇을 담을까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/prompt/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/prompt) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/prompt)

2부 · [원고](../../../src/course/lessons/part2.ts) · 장 ID `prompt`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/prompt/start)에서 먼저 확인할 질문은 “정리한 뒤에도 무엇이 그대로여야 할까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 조건부 생성, 목표와 완료 조건
- **첫 질문** — 리팩터링 뒤 error 필드가 사라진 사례에서 어떤 조건을 요청에 추가할지 직접 써 볼 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/prompt/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/prompt/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/prompt/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/prompt/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “검증 로직이 중복돼. 공통 함수로 정리해 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “중복을 없애면서 오류 응답도 지켰을까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 검색을 빠르게 바꾼 뒤 첫 번째 상품이 달라졌습니다. 응답 시간만 비교해도 될까요?

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
