# 26장 · MCP로 외부 도구를 어떻게 호출할까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/mcp/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/mcp) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/mcp)

6부 · [원고](../../../src/course/lessons/part6.ts) · 장 ID `mcp`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/mcp/start)에서 먼저 확인할 질문은 “0건을 믿으려면 어디까지 읽어야 할까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 호스트·클라이언트·서버, tools/list, tools/call, Tool Search
- **첫 질문** — 도구 정의를 찾는 비용과 도구 결과를 줄이는 비용을 구별하고, 조회 실패를 0건으로 오해하지 않을 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/mcp/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/mcp/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/mcp/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/mcp/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “이번 배포를 막는 이슈를 찾아 줘.” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “더 짧은 조회가 놓친 한 건”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 고객 티켓의 마지막 페이지에 앞서 본 항목이 다시 나타났습니다. 페이지 수만 확인하면 충분할까요?

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
