# 14장 · KV Cache와 Prompt Caching은 어떻게 다를까?

[공동 리뷰 진행표](README.md) · [본문](https://vibecoding-lab.pages.dev/#course/chapter/cache/start) · [원리 참고서](https://vibecoding-lab.pages.dev/#course/reference/cache) · [실험실](https://vibecoding-lab.pages.dev/#course/experiment/cache)

4부 · [원고](../../../src/course/lessons/part4.ts) · 장 ID `cache`

## 다음 세션 메모

아직 공동 리뷰를 시작하지 않았다. 아래 질문은 대화를 시작하기 위한 제안이다.

## 이번 장에서 함께 볼 점

- **원리** — 생성 중 연산 재사용과 요청 간 공통 접두사
- **첫 질문** — KV 캐시와 프롬프트 캐시, 완료 답변 복사를 구분하고 재사용한 입력이 차지하는 공간을 설명할 수 있나요?
- **확인 위치** — [원리 설명](https://vibecoding-lab.pages.dev/#course/chapter/cache/3) · [코드](https://vibecoding-lab.pages.dev/#course/chapter/cache/4) · [비교 실험](https://vibecoding-lab.pages.dev/#course/chapter/cache/5) · [새 업무 적용](https://vibecoding-lab.pages.dev/#course/chapter/cache/6)

## 회차 기록

[회차 양식](template.md)을 사용해 사용자 피드백, 관찰, 합의, 실제 변경 전후, 검증과 다음 행동을 남긴다.
