export type HarnessPhase =
  | 'start'
  | 'context'
  | 'proposal'
  | 'approval'
  | 'authorized'
  | 'saved'
  | 'verified'
  | 'done'
  | 'error'
  | 'stopped'
export type HarnessScenario = 'normal' | 'missing-artifact'
export type HarnessEvent = { actor: '사람' | '모델' | '하네스' | '도구'; text: string }
export type HarnessState = {
  phase: HarnessPhase
  scenario: HarnessScenario
  artifact: string
  approved: boolean
  events: HarnessEvent[]
}
export const noticeDraft = '교육용 공지: 월요일 오전 10시에 팀 회의를 진행합니다.'
export function createHarness(scenario: HarnessScenario = 'normal'): HarnessState {
  return {
    phase: 'start',
    scenario,
    artifact: '',
    approved: false,
    events: [{ actor: '사람', text: '회의 공지 초안을 만들고, 내가 확인한 뒤 저장해 줘.' }],
  }
}
function event(
  state: HarnessState,
  phase: HarnessPhase,
  actor: HarnessEvent['actor'],
  text: string,
  patch: Partial<HarnessState> = {},
): HarnessState {
  return { ...state, ...patch, phase, events: [...state.events, { actor, text }] }
}
export function advanceHarness(state: HarnessState): HarnessState {
  switch (state.phase) {
    case 'start':
      return event(
        state,
        'context',
        '하네스',
        '요청, 회의 시간, 사용할 저장 도구와 완료 기준을 준비했어요.',
      )
    case 'context':
      return event(state, 'proposal', '모델', `이 문장을 저장 도구에 전달해 주세요: ${noticeDraft}`)
    case 'proposal':
      return event(
        state,
        'approval',
        '하네스',
        '문장과 저장 대상이 예시 규칙에 맞아요. 아직 저장하지 않고 사람의 승인을 기다려요.',
      )
    case 'authorized':
      if (!state.approved) return event(state, 'error', '하네스', '유효한 승인이 없어 저장하지 않았어요.')
      return event(state, 'saved', '도구', '저장 요청에 성공 응답을 돌려줬어요.', {
        artifact: state.scenario === 'normal' ? noticeDraft : '',
      })
    case 'saved':
      return state.artifact === noticeDraft
        ? event(
            state,
            'verified',
            '하네스',
            '저장 결과를 다시 읽어 승인받은 문장과 일치하는지 확인했어요.',
          )
        : event(
            state,
            'error',
            '하네스',
            '성공 응답은 왔지만 실제 저장 내용이 없어요. 완료로 표시하지 않고 확인이 필요한 상태로 멈췄어요.',
          )
    case 'verified':
      if (!state.approved || state.artifact !== noticeDraft) return event(state, 'error', '하네스', '완료 조건을 다시 확인하지 못했어요.')
      return event(
        state,
        'done',
        '하네스',
        '승인된 내용의 저장과 확인이 끝났어요. 이제 작업 완료로 표시해요.',
      )
    default:
      return state
  }
}
export function approveHarness(state: HarnessState): HarnessState {
  return state.phase === 'approval'
    ? event(state, 'authorized', '사람', '화면에 보인 이 공지 초안의 저장을 승인했어요.', {
        approved: true,
      })
    : state
}
export function stopHarness(state: HarnessState): HarnessState {
  return ['done', 'error', 'stopped'].includes(state.phase)
    ? state
    : event(
        state,
        'stopped',
        '사람',
        '작업을 중단했어요. 이후 단계는 실행하지 않지만, 이미 저장된 결과는 그대로 남아요.',
      )
}
export type Receipt = { operationId: string; text: string; entryIndex: number }
export type DurableStore = { entries: string[]; receipts: Record<string, Receipt> }
export function emptyStore(): DurableStore {
  return { entries: [], receipts: {} }
}
export function appendOnce(
  store: DurableStore,
  operationId: string,
  text: string,
): { store: DurableStore; status: 'written' | 'duplicate' | 'conflict'; receipt?: Receipt } {
  const previous = Object.hasOwn(store.receipts, operationId) ? store.receipts[operationId] : undefined
  if (previous)
    return previous.text === text
      ? { store, status: 'duplicate', receipt: previous }
      : { store, status: 'conflict' }
  const receipt = { operationId, text, entryIndex: store.entries.length }
  return {
    store: {
      entries: [...store.entries, text],
      receipts: { ...store.receipts, [operationId]: receipt },
    },
    status: 'written',
    receipt,
  }
}
export type JobCheckpoint = {
  jobId: string
  operationId: string
  payload: string
  nextAction: 'confirm-or-retry'
  done: boolean
}
export function interruptedJob() {
  const checkpoint: JobCheckpoint = {
    jobId: 'notice-01',
    operationId: 'notice-01:add',
    payload: noticeDraft,
    nextAction: 'confirm-or-retry',
    done: false,
  }
  // The write succeeded, but the acknowledgement never reached the runner.
  const result = appendOnce(emptyStore(), checkpoint.operationId, checkpoint.payload)
  return { store: result.store, checkpoint }
}
export function recoverJob(store: DurableStore, checkpoint: JobCheckpoint | null) {
  const operationId = checkpoint?.operationId ?? 'new-job-02:add'
  const payload = checkpoint?.payload ?? noticeDraft
  const result = appendOnce(store, operationId, payload)
  return {
    ...result,
    done: !!result.receipt && result.store.entries[result.receipt.entryIndex] === payload && result.store.entries.filter(entry => entry === payload).length === 1,
  }
}
