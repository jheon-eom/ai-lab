import type { sources } from './sources'
export type Step = { title: string; code: string; value: string; note: string }
export type Trial = { name: string; calls?: number; output: string; tokens: number; seconds: number; check: string }
export type Lesson = {
  paired?: boolean
  source: keyof typeof sources
  caseTitle: string
  concept: string
  situation: string
  scene?: { speaker?: '개발자' | 'Claude'; text: string }[]
  followup?: { question: string; prompt: string; reply: string; bridge: string; lab: string; example: string }
  prediction: string
  comparison?: {
    result: string
    question: string
    scenario: string
    prompt: string
    code: string
    takeaway: string
  }
  mechanism: string
  details?: [string, string, string, string]
  limit: string
  steps: Step[]
  trials: Trial[]
  decision: string
  reversal: string
  nextCase: string
  application: string
}
