# 03장 · LLM은 문맥을 어떻게 이해할까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/attention/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/attention) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/attention)

1부 · [원고](../../../src/course/lessons/part1.ts) · 장 ID `attention`

## 다음 세션 메모

공동 리뷰 미시작. [로컬 보강본](http://127.0.0.1:5186/#course/chapter/attention/start)에서 먼저 확인할 질문은 “두 save를 구분하는 단서는 어디에 있을까요?”이다.

## 이번 장에서 함께 볼 점

- **원리** — 임베딩, Attention, Transformer
- **첫 질문** — 두 save 함수 중 실제 호출 대상을 찾는 데 import가 왜 유용한지, 그림의 가중치와 실제 증거를 구분할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/attention/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/attention/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/attention/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/attention/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.

## 2027-01-01 · D44 사전 보강

첫 요청 “save를 호출했는데 서버에서 기록이 안 보여. 어디부터 볼까?” 뒤에 관찰과 후속 요청을 추가했다. 5절에서 “파일 두 개를 더 읽으면 판단이 달라질까요?”를 중심으로 결과와 처리량을 비교한다. 6절 적용 사례는 다음과 같다.

> 운영 서버의 TIMEOUT은 2초인데 세 설정 파일에는 각각 2초, 5초, 10초가 적혀 있습니다.

[자체 검증](../reviews.md)과 사용자 확인을 구분한다. 공개 배포와 공동 리뷰는 진행하지 않았다.
