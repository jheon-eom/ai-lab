import { commuteRun } from '../prologueData'
import type { Mission } from '../Mission'
import type { Support } from '../SupportPractice'
import type { Timing } from '../TimingPractice'
import type { Release } from '../ReleasePractice'
import type { AssessmentState } from '../Assessment'
import type { Triage } from '../Triage'
import type { Batch } from '../BatchPractice'
import type { DispatchState } from '../DispatchPractice'
import type { VersionState } from '../VersionPractice'
import type { Confidence } from '../ConfidencePractice'
import type { TrainingState } from '../TrainingPractice'
import type { OptimizationState } from '../OptimizationPractice'
import type { LanguageState } from '../LanguagePractice'
import type { LogState } from '../LogPractice'
import type { QState } from '../Qkv'
import type { AttentionState } from '../Attention'
import type { MaskState } from '../Mask'
import type { HeadsState } from '../Heads'
import type { PositionState } from '../Position'
import type { BlockState } from '../Block'
import type { DecoderState } from '../Decoder'
import type { CleanState } from '../Clean'
import type { BpeState } from '../Bpe'
import type { LessonId } from './chapters'
import { chosenRun, type RecordState } from '../workshopState'
import { workshops } from '../workshops'
import * as decisions from './decisions'
import * as labels from './choices'
import { generate } from '../releaseData'
import { score, recent, models } from '../evaluationData'
import { evaluateTriage } from '../neuronData'
import { runBatch } from '../matrixData'
import { routeTickets, policies as dispatchPolicies } from '../mlpData'
import { evaluate as evaluateVersion, plans as encoders } from '../embeddingData'
import { assess, policies as thresholds } from '../softmaxData'
import { gradeTraining } from '../backpropData'
import { trials } from '../optimizerData'
import { serve, policies as servicePolicies } from '../languageData'
import { initialRows, inspectLog } from '../rnnData'
import { questions } from '../qkvData'
import { report } from '../attentionData'
import { bundles, decisions as maskDecisions, evaluate as warning } from '../maskData'
import { prompts, evidence } from '../headsData'
import { formats, assess as checkTime } from '../positionData'
import { variants, blockRun } from '../blockData'
import { limits, memoRun } from '../decoderData'
import { firstIds, review } from '../cleanData'
import { plans, assessBatch } from '../bpeData'

export type History = {
  mission: Mission
  support: Support
  timing: Timing
  release: Release
  assessment: AssessmentState
  triage: Triage
  batch: Batch
  dispatch: DispatchState
  version: VersionState
  confidence: Confidence
  training: TrainingState
  optimization: OptimizationState
  language: LanguageState
  logState: LogState
  query: QState
  attention: AttentionState
  mask: MaskState
  heads: HeadsState
  position: PositionState
  block: BlockState
  decoder: DecoderState
  cleanState: CleanState
  bpe: BpeState
  records: Record<string, RecordState>
}
export type Entry = { first: string; retry?: string; decision?: string; finished: boolean; detail?: string }
type Pair<T, U> = { first?: T; retry?: U; decision?: number; stage?: string; transfer?: number }

// The journal reads the same attempt objects as the activity. No parallel progress store.
function entry<T, U = T>(
  state: Pair<T, U>,
  choices: string[],
  format: (value: T) => string,
  replay: (value: U) => string,
): Entry | undefined {
  if (state.first === undefined) return
  return {
    first: format(state.first),
    retry: state.retry === undefined ? undefined : replay(state.retry),
    decision: state.decision === undefined ? undefined : choices[state.decision],
    finished: state.decision !== undefined && (state.stage === 'finish' || state.transfer !== undefined),
  }
}
function pair<T>(state: Pair<T, T>, choices: string[], format: (value: T) => string) {
  return entry(state, choices, format, format)
}
const rows = (ids: number[]) => ids.map((i) => i + 1).join('·') + '행'
function log(ids: number[]) {
  const r = inspectLog(ids)
  return rows(ids) + ' · 근거 ' + r.evidence + '/2 · ' + r.tokens + '토큰'
}
function table(ids: string[]) {
  const r = review(ids)
  return ids.join('·') + ' · 적중 ' + r.hits + '/' + ids.length + ' · 구성 오류 ' + r.errors + '건'
}

export function buildLog(s: History) {
  const selected = s.logState.retry ?? initialRows[s.logState.first ?? 3]
  const logbook: Partial<Record<LessonId, Entry | undefined>> = {
    start: pair(
      { ...s.mission, decision: s.mission.verdict, stage: s.mission.phase },
      decisions.commute,
      (a) => {
        const r = commuteRun(a)
        return (
          labels.commuteStrategies[a.strategy] +
          (a.strategy === 2 ? '' : ' · ' + labels.weatherSources[a.source]) +
          ' · 근거 없는 단정 ' +
          r.risk +
          '건 · ' +
          (r.input + r.output) +
          '토큰'
        )
      },
    ),
    'day-one': pair(
      s.support,
      decisions.support,
      (a) => labels.supportInputs[a.input] + ' → ' + labels.supportResults[a.input].text,
    ),
    trigram: pair(
      s.timing,
      decisions.timing,
      (a) => labels.timingPrompts[a.input] + ' → ' + labels.timingOutcomes[a.input][1],
    ),
    sampling: pair(s.release, decisions.release, (a) => {
      const r = generate(a.strategy)
      return (
        labels.releasePlans[a.strategy] +
        ' · 유효 초안 ' +
        r.valid.length +
        '개 · ' +
        (r.input + r.output) +
        '토큰'
      )
    }),
    evaluation: pair(s.assessment, decisions.assessment, (a) =>
      a.model === 2
        ? '직접 입력 · 추천 보류'
        : models[a.model] + ' · 검증 ' + score(recent, a.model).hits + '/4',
    ),
    neuron: pair(
      s.triage,
      decisions.triage,
      (a) => labels.triageStrategies[a.strategy] + ' · ' + evaluateTriage(a).summary,
    ),
    matrix: pair(s.batch, decisions.batch, (a) => {
      const r = runBatch(a.plan)
      return labels.batchPlans[a.plan] + (r ? ' · 첫 응답 ' + r.first + '칸 · 전체 ' + r.total + '칸' : '')
    }),
    mlp: pair(s.dispatch, decisions.dispatch, (a) => {
      const r = routeTickets(a.policy, 0)
      return dispatchPolicies[a.policy] + ' · 오배정 ' + r.errors + '건 · 검토 ' + r.reviews + '건'
    }),
    embedding: pair(s.version, decisions.version, (a) => {
      const r = evaluateVersion(a.plan)
      return encoders[a.plan] + ' · 오배정 ' + r.errors + '건 · 검토 ' + r.reviews + '건'
    }),
    softmax: pair(s.confidence, decisions.confidence, (a) => {
      const r = assess(a.policy)
      return thresholds[a.policy] + ' · 오전송 ' + r.errors + '건 · 검토 ' + r.reviews + '건'
    }),
    backprop: pair(s.training, decisions.training, (a) => {
      const r = gradeTraining(a.plan)
      return (
        labels.trainingPlans[a.plan] +
        (a.plan === 2 ? '' : ' · 기존 ' + r.old + '/3 · 신규 ' + r.fresh + '/2')
      )
    }),
    optimizer: pair(s.optimization, decisions.optimization, (a) => {
      const r = trials[a.plan]
      return r.label + ' · 최종 손실 ' + r.last.toFixed(3) + '비트 · ' + (r.pass ? '조건 충족' : '기준 미달')
    }),
    language: pair(s.language, decisions.language, (a) => {
      const r = serve(a, 0)
      return (
        r.name +
        ' · ' +
        servicePolicies[a.policy] +
        ' · 검증 정답 ' +
        r.hits +
        '/4 · 오추천 ' +
        r.errors +
        '건'
      )
    }),
    rnn: entry(s.logState, decisions.log, (i) => log(initialRows[i]), log),
    qkv: pair(
      s.query,
      decisions.query,
      (i) =>
        questions[i] +
        ' → ' +
        (selected.includes(i === 0 ? 0 : 5) ? (i === 0 ? '원인 1행' : '증상 6행') : '일치 근거 없음'),
    ),
    attention: pair(s.attention, decisions.attention, (ids) => {
      const r = report(ids)
      return rows(ids) + ' · 근거 ' + r.hits + '/2 · ' + r.tokens + '토큰'
    }),
    mask: pair(
      s.mask,
      maskDecisions,
      (i) => bundles[i] + ' · 적중 ' + warning(i).hits + '/4' + (warning(i).leak ? ' · 시점 위반' : ''),
    ),
    heads: pair(s.heads, decisions.heads, (i) => prompts[i] + ' · 유효 인용 ' + evidence[i].hits + '/2'),
    position: pair(s.position, decisions.position, (i) => formats[i] + ' · 검증 ' + checkTime(i).hits + '/2'),
    block: pair(s.block, decisions.block, (i) => variants[i] + ' · 보존 ' + blockRun(i).hits + '/3'),
    decoder: pair(s.decoder, decisions.decoder, (i) => {
      const r = memoRun(i)
      return limits[i] + ' · 본문 ' + r.hits + '/3 · ' + (r.ended ? '종료 확인' : '종료 미확인')
    }),
    clean: entry(s.cleanState, decisions.clean, (i) => table(firstIds(i)), table),
    bpe: pair(s.bpe, decisions.bpe, (i) => plans[i] + ' · 경로 ' + assessBatch(i).delivered + '/3'),
  }
  if (logbook.mlp && s.dispatch.decision === 1 && s.dispatch.retry && s.dispatch.retry.policy >= 2)
    logbook.mlp.decision = '모두 ReLU 모델로 자동 배정'
  for (const lab of workshops) {
    const state = s.records[lab.id]
    if (!state) continue
    const describe = (slot: number) => {
      const [hits, tokens, cost] = lab.runs[slot]
      return (
        lab.choices[slot % 2] +
        ' · ' +
        lab.versions[Math.floor(slot / 2)] +
        ' · 충족 ' +
        hits +
        '/' +
        lab.target +
        ' · ' +
        tokens +
        '토큰 · 비용 ' +
        cost +
        '점'
      )
    }
    const data = entry(state, decisions.workflow, describe, (i) => describe(i + 2))
    const slot = chosenRun(state)
    if (data && slot !== undefined) {
      data.detail =
        (state.decision === 3 ? '보류한 후보' : '판단 대상') +
        ' · ' +
        describe(slot) +
        ' / ' +
        lab.runs[slot][3]
    }
    logbook[lab.id] = data
  }
  return logbook
}
