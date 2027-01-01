# 21장 · 에이전트는 어떻게 일할까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/agent/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/agent) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/agent)

6부 · [원고](../../../src/course/lessons/part6.ts) · 장 ID `agent`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/agent/start)에서 먼저 확인할 질문은 “제안이 실제 수정으로 이어졌는지 어떻게 알까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 관찰, 도구 호출, 상태 갱신, 종료
- **첫 질문** — 수정 코드를 제안한 상태와 실제로 파일을 바꾸고 검증한 상태를 어떤 기록으로 구분하나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/agent/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/agent/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/agent/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/agent/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “빈 목록에서 첫 항목을 읽다가 실패해. 어떻게 고치면 돼?” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “제안, 파일 변경, 검증을 구분할 수 있을까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 문서의 링크 열 개가 깨졌습니다. 응답이 정상인 새 주소로 모두 바꿔도 될까요?

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
