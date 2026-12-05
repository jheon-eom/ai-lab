// The three stages the home page and the intro's course map both describe.
// Each stage is a run of sidebar groups, in registry order.
export const courseStages = [
  { name: '원리', groups: ['하드웨어', '신경망', 'LLM 파이프라인', '통합'] },
  { name: '활용과 검증', groups: ['활용과 검증'] },
  { name: '실전 설계', groups: ['실전 설계'] },
]

/** 1-based stage number for a sidebar group, or undefined for groups outside the stages (the intro). */
export function stageOf(group: string): { step: number; name: string } | undefined {
  const index = courseStages.findIndex((stage) => stage.groups.includes(group))
  return index < 0 ? undefined : { step: index + 1, name: courseStages[index].name }
}
