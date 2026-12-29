export type RecordState = {
  consulted?: boolean
  first?: number
  cause?: number
  feature?: number
  edits?: Record<number, number>
  retry?: number
  decision?: number
  transfer?: number
  usage?: Record<number, number>
  doc?: number
}
export function pending(step: number, s: RecordState) {
  if (step === 0) return s.cause === undefined
  if (step === 1) return !Object.values(s.edits ?? {}).includes(1)
  if (step === 2) return s.decision === undefined
  return s.transfer === undefined
}
