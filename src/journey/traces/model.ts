import type { Workshop } from '../workshops'
import type { LessonFile } from '../SourceFile'

export type Id = Workshop['id']
export type Options = { method: number; variant: number; setting: number; fixed: boolean }
export type Frame = {
  label: string
  cells: string[]
  detail: string
  warning: boolean
  // Python line that produced this observation, one-based.
  line: number
}
export type Plot =
  | { type: 'time'; intervals: [number, number][]; threshold: number }
  | { type: 'bars'; name: string; amounts: number[]; max: number; unit: string; threshold?: number }
  | { type: 'budget'; parts: [string, number][]; limit: number }
  | { type: 'checks'; names: string[]; values: boolean[][] }
export type Trace = {
  plot?: Plot
  lines: LessonFile['lines']
  frames: Frame[]
  summary: string
  pass: boolean
  reason: string
  // Machine-readable result used to check the displayed Python against the browser.
  result: unknown[]
}
export type Experiment = {
  feature: number
  title: string
  goal: string
  input: [string, string, string]
  setting: [string, string, string]
  patch: [string, string]
  columns: string[]
  unit: string
  formula: string
  field: string
  run: (options: Options) => Trace
}
export const row = (text: string, meaning: string, example: unknown) => ({
  text,
  meaning,
  example: typeof example === 'string' ? example : JSON.stringify(example),
})
export const py = (v: unknown) => JSON.stringify(v)
export const frame = (
  label: string,
  cells: string[],
  detail: string,
  warning: boolean,
  line: number,
): Frame => ({ label, cells, detail, warning, line })
