import type { CaseSet, EvalCase, EvalSummary, PrewrittenOutput } from '../types'

/**
 * C2 평가 집계기 — 순수 함수. UI에 의존하지 않고 fixture만으로 결과를 계산한다.
 *
 * 명세 §10 순수 로직 테스트: 실행 사례만 분모, A/B 재현, 빈 집합 처리.
 *   - `total`은 이 집계에 실제로 참여한 사례 수 (분모).
 *   - `formatTotal`은 형식 사례 중 실제 실행된 수. 형식 사례가 없으면 0, formatPassed = undefined.
 *   - 회귀 카운트는 draftId === 'B'에서만 의미가 있다. A에서는 항상 0.
 */
export function summarizeEval(
  draftId: 'A' | 'B',
  set: CaseSet,
  cases: EvalCase[],
  outputs: PrewrittenOutput[],
): EvalSummary {
  const casesInSet = cases.filter((c) => c.set === set)
  const outputsForDraft = outputs.filter((o) => o.draftId === draftId)
  const outputByCaseId = new Map(outputsForDraft.map((o) => [o.caseId, o]))

  // 이 집계에 실제로 참여한 사례 = fixture set에 있고 사전 작성 출력도 있는 사례.
  const executed = casesInSet.filter((c) => outputByCaseId.has(c.id))

  const total = executed.length
  let contentPassed = 0
  let regressions = 0
  const failedCaseIds: string[] = []
  const regressionCaseIds: string[] = []
  const formatExecuted = executed.filter((c) => c.kind === 'format')
  let formatPassed = 0

  for (const c of executed) {
    const o = outputByCaseId.get(c.id)!
    if (o.scored.contentCorrect) {
      contentPassed += 1
    } else {
      failedCaseIds.push(c.id)
    }
    if (c.kind === 'format' && o.scored.formatOk) {
      formatPassed += 1
    }
    if (draftId === 'B' && o.scored.regressionFromA) {
      regressions += 1
      regressionCaseIds.push(c.id)
    }
  }

  const formatTotal = formatExecuted.length
  const summary: EvalSummary = {
    draftId,
    setUsed: set,
    total,
    contentPassed,
    formatTotal,
    regressions,
    failedCaseIds,
    regressionCaseIds,
  }
  if (formatTotal > 0) summary.formatPassed = formatPassed
  return summary
}

/**
 * A/B의 사례별 결과를 나란히 꺼내 한 번에 비교. UI 매트릭스 렌더링을 도와주는 헬퍼.
 * 분모 및 회귀 카운트는 여기서 직접 만들지 않고 `summarizeEval`을 호출해 쓸 것.
 */
export interface CaseComparison {
  caseId: string
  a?: PrewrittenOutput
  b?: PrewrittenOutput
  regression: boolean
}

export function compareByCase(
  cases: EvalCase[],
  outputs: PrewrittenOutput[],
): CaseComparison[] {
  const aOutputs = new Map(outputs.filter((o) => o.draftId === 'A').map((o) => [o.caseId, o]))
  const bOutputs = new Map(outputs.filter((o) => o.draftId === 'B').map((o) => [o.caseId, o]))
  return cases.map((c) => {
    const b = bOutputs.get(c.id)
    return {
      caseId: c.id,
      a: aOutputs.get(c.id),
      b,
      regression: !!(b && b.scored.regressionFromA),
    }
  })
}

/**
 * 사례별 정답 기준을 통과했는지 짧게 색인 문자열로 되돌린다.
 * UI 테이블에서 셀 하나를 렌더링할 때 사용.
 */
export function cellState(o: PrewrittenOutput | undefined): 'pending' | 'pass' | 'fail' | 'format-fail' {
  if (!o) return 'pending'
  if (o.scored.contentCorrect) {
    if (o.scored.formatOk === false) return 'format-fail'
    return 'pass'
  }
  return 'fail'
}
