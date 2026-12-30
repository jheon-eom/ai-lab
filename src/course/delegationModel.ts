// Chapter 23 fixtures. These are teaching assumptions, not Claude telemetry.
export const modes = ['parallel', 'serial', 'button'] as const
export type Mode = (typeof modes)[number]
export const cases: Record<Mode, string> = {
  parallel: '장애 · 병렬 조사',
  serial: '장애 · 순차 조사',
  button: '버튼 색상 수정',
}
export const durations = [30, 35, 40, 45]
export function compare(mode: Mode) {
  if (mode === 'button')
    return {
      agents: 3,
      direct: { tokens: 3200, context: null, seconds: 12 },
      delegated: { tokens: 15800, context: null, seconds: 28 },
    }
  const agents = durations.length
  const original = 8000 + 60000
  const investigation = mode === 'parallel' ? Math.max(...durations) : durations.reduce((a, b) => a + b, 0)
  return {
    agents,
    direct: { tokens: 12000 + original + 2000, context: original, seconds: 40 * agents + 20 },
    delegated: {
      tokens: 26000 * agents + 20000,
      context: 8000 + 1000 * agents,
      seconds: 5 + investigation + 25,
    },
  }
}
