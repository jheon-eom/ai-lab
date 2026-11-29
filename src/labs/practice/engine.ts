/** Deterministic educational calculations. No remote model or search service is called. */
export function rankingMetrics(ranking: readonly string[], relevant: readonly string[], k: number) {
  const unique = [...new Set(ranking)]
  const truth = new Set(relevant)
  const cutoff = Math.max(1, Math.floor(k))
  const top = unique.slice(0, cutoff)
  const hits = top.filter((id) => truth.has(id)).length
  const first = top.findIndex((id) => truth.has(id))
  return {
    top,
    hits,
    precision: hits / cutoff,
    recall: truth.size ? hits / truth.size : 0,
    reciprocalRank: first < 0 ? 0 : 1 / (first + 1),
  }
}
export function reciprocalRankFusion(rankings: readonly (readonly string[])[], constant = 60) {
  const scores = new Map<string, number>()
  for (const ranking of rankings)
    [...new Set(ranking)].forEach((id, i) =>
      scores.set(id, (scores.get(id) ?? 0) + 1 / (constant + i + 1)),
    )
  return [...scores].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id)
}
export type BudgetInput = {
  requests: number
  inputTokens: number
  outputTokens: number
  inputRate: number
  outputRate: number
  cachedRate: number
  cachedFraction: number
  retryFraction: number
}
export function estimateBudget(x: BudgetInput) {
  const fraction = (n: number) => Math.min(1, Math.max(0, n))
  const positive = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0)
  const attempts = positive(x.requests) * (1 + fraction(x.retryFraction))
  const cached = fraction(x.cachedFraction)
  const input =
    (positive(x.inputTokens) *
      ((1 - cached) * positive(x.inputRate) + cached * positive(x.cachedRate))) /
    1e6
  const output = (positive(x.outputTokens) * positive(x.outputRate)) / 1e6
  return {
    attempts,
    perAttempt: input + output,
    monthly: attempts * (input + output),
    input: attempts * input,
    output: attempts * output,
  }
}
export function percentile(values: readonly number[], p: number) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.max(0, Math.ceil(Math.min(1, Math.max(0, p)) * sorted.length) - 1)]
}
export function completionTime(
  firstTokenMs: number,
  outputTokens: number,
  tokensPerSecond: number,
) {
  return (
    Math.max(0, firstTokenMs) / 1000 + Math.max(0, outputTokens - 1) / Math.max(1, tokensPerSecond)
  )
}
export function normalizeKorean(text: string) {
  return text.normalize('NFC')
}
export function documentTotal(unit: '원' | '천원', values: readonly number[]) {
  return values.reduce((sum, value) => sum + value, 0) * (unit === '천원' ? 1000 : 1)
}
