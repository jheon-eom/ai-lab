import type { PromptSpec } from '../types'

/**
 * C1 학습자가 편집한 다섯 요소 + few-shot 슬롯을 사용해 최종 프롬프트 미리보기 텍스트를 만든다.
 * 실제 모델 호출은 없고, "이 프롬프트가 이렇게 조립됩니다" 미리보기용.
 */
export type PromptSegmentKey = 'goal' | 'input' | 'constraints' | 'completion' | 'uncertainty' | 'fewShotCount'

/** 조립된 프롬프트의 한 구간. key는 그 구간을 만든 명세 필드. */
export interface PromptSegment {
  key: PromptSegmentKey
  text: string
}

/**
 * 명세 필드별로 프롬프트의 어느 구간이 만들어지는지 돌려준다.
 * 비어 있는 필드는 구간을 만들지 않는다(입력·근거는 문서 색인이 있으면 항상 만들어진다).
 */
export function buildPromptSegments(spec: PromptSpec, docsSummary: string): PromptSegment[] {
  const parts: PromptSegment[] = []
  if (spec.goal.trim()) parts.push({ key: 'goal', text: `# 목표\n${spec.goal.trim()}` })
  if (spec.input.trim() || docsSummary) {
    parts.push({ key: 'input', text: `# 입력·근거\n${[spec.input.trim(), docsSummary].filter(Boolean).join('\n')}` })
  }
  if (spec.constraints.trim()) parts.push({ key: 'constraints', text: `# 제약\n${spec.constraints.trim()}` })
  if (spec.completion.trim()) parts.push({ key: 'completion', text: `# 완료 기준\n${spec.completion.trim()}` })
  if (spec.uncertainty.trim()) parts.push({ key: 'uncertainty', text: `# 불확실성 처리\n${spec.uncertainty.trim()}` })
  if (spec.fewShotCount > 0) {
    parts.push({
      key: 'fewShotCount',
      text: `# 예시\n(fixture에 정의된 ${spec.fewShotCount}개의 few-shot 예시가 여기에 자동 삽입됩니다.)`,
    })
  }
  return parts
}

/** 구간을 빈 줄로 이어 붙인 최종 문자열. 복사되는 내용과 화면의 구간 표시가 항상 같은 원본에서 나온다. */
export function buildPromptPreview(spec: PromptSpec, docsSummary: string): string {
  return buildPromptSegments(spec, docsSummary)
    .map((seg) => seg.text)
    .join('\n\n')
}

/**
 * 다섯 요소 각각이 채워졌는지 점검. 자유 편집 프롬프트의 "명세 체크리스트" 상태를 만든다.
 * 명세 §4 C1: "자유 편집은 명세 체크리스트로만 검토하고, 출력 비교는 명시된 기준안의 고정 예시에 한정한다."
 */
export interface SpecChecklist {
  goal: boolean
  input: boolean
  constraints: boolean
  completion: boolean
  uncertainty: boolean
  fewShotSlot: boolean
  filledCount: number
  totalRequired: number
}

export function specChecklist(spec: PromptSpec): SpecChecklist {
  const goal = spec.goal.trim().length > 0
  const input = spec.input.trim().length > 0
  const constraints = spec.constraints.trim().length > 0
  const completion = spec.completion.trim().length > 0
  const uncertainty = spec.uncertainty.trim().length > 0
  const fewShotSlot = spec.fewShotCount > 0
  const filledCount = [goal, input, constraints, completion, uncertainty].filter(Boolean).length
  return {
    goal,
    input,
    constraints,
    completion,
    uncertainty,
    fewShotSlot,
    filledCount,
    totalRequired: 5,
  }
}
