import { sequence, generate, chat } from './training'
import { spec, cache, rag } from './service'
import { serve, tools, harness, deploy } from './operations'
import type { Experiment, Id, Options } from './model'
import type { RecordState } from '../workshopState'

export const experiments: Record<Id, Experiment> = {
  sequence,
  generate,
  chat,
  spec,
  cache,
  rag,
  serve,
  tools,
  harness,
  deploy,
}
export function configuration(id: Id, s: RecordState): Options {
  return {
    method: s.traceMethod ?? s.first ?? 0,
    variant: s.variant ?? 0,
    setting: s.setting ?? 0,
    fixed: !!s.edits?.[experiments[id].feature],
  }
}

export function replay(id: Id, state: RecordState, method: number) {
  const exp = experiments[id]
  const config = configuration(id, state)
  const fixed = Boolean(state.usage?.[exp.feature] ?? config.fixed)
  return exp.run({ ...config, method, fixed })
}
