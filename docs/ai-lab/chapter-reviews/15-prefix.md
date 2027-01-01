# 15장 · 캐시는 왜 깨질까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/prefix/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/prefix) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/prefix)

4부 · [원고](../../../src/course/lessons/part4.ts) · 장 ID `prefix`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/prefix/start)에서 먼저 확인할 질문은 “시각을 맨 뒤로 옮기면 몇 번부터 이득일까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 접두사 변경, 수명, 쓰기·읽기 단가
- **첫 질문** — 캐시가 깨진 이유가 접두사 변경인지 만료인지, 가상 비용이 언제 이득으로 바뀌는지 구별되나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/prefix/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/prefix/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/prefix/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/prefix/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “세 요청이 어디서부터 달라지는지 비교해 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “같은 설명서가 매번 새로 저장된다면?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 정책은 일주일마다 바뀌지만 같은 버전으로 들어오는 두 요청 사이에 저장 기간이 끝납니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
