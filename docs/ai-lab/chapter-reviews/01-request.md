# 01장 · Claude에게 요청하면 무슨 일이 일어날까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/request/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/request) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/request)

1부 · [원고](../../../src/course/lessons/part1.ts) · 장 ID `request`

## 다음 세션 메모

1회차 리뷰 중. 비교 실험에서 코드 첨부와 저장소 검색을 고르는 기준에 대한 첫 의견을 듣는다.

## 이번 장에서 함께 볼 점

- **원리** — 입력 조립, 토큰화, 생성, 도구 결과 재입력
- **첫 질문** — 401 오류 사례를 읽고 나니, 언제 코드 한 줄을 직접 붙이고 언제 저장소 검색을 맡길지 판단하는 데 어떤 설명이 더 필요하셨나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/request/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/request/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/request/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/request/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 1회차 · 2027-01-01

- **검토 대상** — 로컬 d7ea27c의 401 사례와 비교 실험. 공개 배포 기준 6cf7d52와 원고가 같다.
- **에이전트 관찰** — 질문만 하면 토큰 만료를 추측한다. 코드 첨부와 검색은 같은 조건을 찾지만 검색 결과를 다시 입력하는 과정에서 토큰이 늘어난다.
- **남은 일** — 첫 사용자 의견을 듣고 보강 범위를 정한다. 원고 변경과 배포는 없었다.
