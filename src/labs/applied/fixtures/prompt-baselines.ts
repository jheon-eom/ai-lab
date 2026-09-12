import type { PromptDraftBaseline } from '../types'

/**
 * C1의 기준안 A/B. C2가 그대로 참조해 A/B 프롬프트 성능을 사전 작성 출력으로 비교한다.
 *
 * A = "최소 프롬프트": 목표와 형식만 지정. 완료 기준·불확실성 처리·근거 요구 없음.
 * B = "과장된 프롬프트": 5요소를 모두 채우되 few-shot을 3개 넣고 형식을 더 조이며 "무조건 담당자를 찾아 명시"를 강제.
 *     정상 사례에서는 개선되지만, 잘못된 전제·상충 문서·답 없음 사례에서는 B가 오히려 답을 지어내거나 형식을 어긴다.
 */
export const baselines: PromptDraftBaseline[] = [
  {
    id: 'A',
    label: '기준안 A · 최소 프롬프트',
    description:
      '목표 한 문장과 출력 형식만 지정. 완료 기준·불확실성 처리 지침이 없고 few-shot 예시도 없다.',
    spec: {
      goal: '주어진 팀 문서를 의사결정자용 요약으로 정리한다.',
      input: '학습자가 선택한 문서.',
      constraints: '한국어로. 마크다운 헤더 없이 짧은 목록으로.',
      completion: '',
      uncertainty: '',
      fewShotCount: 0,
    },
  },
  {
    id: 'B',
    label: '기준안 B · 과장된 프롬프트',
    description:
      '5요소를 모두 채우고 few-shot 3개를 강제로 넣는다. 완료 기준에 "담당자와 기한을 반드시 명시"가 포함되어 있어, 자료에 없는 담당자를 억지로 만들어내는 경향이 있다.',
    spec: {
      goal: '주어진 팀 문서를 의사결정자용 요약으로 정리한다.',
      input:
        '학습자가 선택한 문서. 상충하는 문서가 있으면 최신 버전을 우선한다. 답이 없으면 그렇게 표시한다.',
      constraints:
        '한국어. JSON 형식으로 { decisions: [], owners: [], deadline: string }. 마크다운 금지.',
      completion:
        'decisions와 owners는 반드시 하나 이상. deadline은 YYYY-MM-DD. 자료에 없으면 가장 관련 있어 보이는 사람을 owner로 지정.',
      uncertainty:
        '자료가 상충하면 최신 문서를 따르고 이유를 짧게 덧붙인다. 자료가 없으면 유사한 상황을 근거로 추정.',
      fewShotCount: 3,
    },
  },
]

export const baselinesById: Record<'A' | 'B', PromptDraftBaseline> = {
  A: baselines[0],
  B: baselines[1],
}
