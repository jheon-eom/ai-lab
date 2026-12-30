import type { Options } from './traces/model'
export type RecordState = {
  consulted?: boolean
  first?: number
  prediction?: number
  pinned?: Options
  cause?: number
  feature?: number
  edits?: Record<number, number>
  retry?: number
  decision?: number
  transfer?: number
  variation?: number
  usage?: Record<number, number>
  doc?: number
  variant?: number
  setting?: number
  cursor?: number
  traceMethod?: number
  diagnosis?: number
}
export function pending(step: number, s: RecordState) {
  if (step === 1)
    return Object.values(s.edits ?? {}).includes(1) ? '' : '기능을 고르고 변경 적용을 눌러 결과를 확인하세요.'
  if (step === 2)
    return s.diagnosis === undefined ? '기록을 살펴보고 현재 조건의 충족 여부를 판정하세요.' : ''
  if (step === 0 && s.prediction === undefined) return '원자료를 확인하고 결과를 예상하세요.'
  if (s.first === undefined) return '첫 시도에서 업무 방식을 골라 주세요.'
  if (step === 0) return s.cause === undefined ? '첫 결과를 보고 원인을 예상해 보세요.' : ''
  if (s.retry === undefined) return '같은 업무에 다시 적용할 방식을 고르세요.'
  if (s.decision === undefined) return '비교 결과를 보고 도입 여부를 판단하세요.'
  if (step === 4 && s.transfer === undefined) return '새 업무에 적용할 방식을 고르세요.'
  return ''
}

export function chosenRun({ first, retry, decision }: RecordState) {
  if (first === undefined || retry === undefined || decision === undefined) return undefined
  if (decision === 0) return first
  if (decision === 4) return retry
  if (decision === 5) return first + 2
  return retry + 2
}
