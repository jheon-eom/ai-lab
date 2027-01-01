# 31장 · 에이전트 작업 환경에 어떤 기술을 조합할까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/agent-environment/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/agent-environment) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/agent-environment)

7부 · [원고](../../../src/course/lessons/part7.ts) · 장 ID `agent-environment`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/agent-environment/start)에서 먼저 확인할 질문은 “어떤 기능을 빼더라도 남아야 할 근거는 무엇일까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — CLAUDE.md, 메모리, Skills, MCP, Hooks, 서브 에이전트, 코드 모드, 루프
- **첫 질문** — 릴리스 점검에서 불필요한 자동화를 걷어 내면서 승인 경계는 어떻게 유지할지 설계할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/agent-environment/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/agent-environment/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/agent-environment/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/agent-environment/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “이번 버전의 배포 준비 상태를 정리해 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “같은 보고서를 더 적은 작업으로 만들 수 있을까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 문서 한 줄만 바뀌었고 자동 검사는 끝났습니다. 지난 절차를 전부 돌릴까요?

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
