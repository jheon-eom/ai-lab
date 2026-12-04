export const QUIZ_DRAFT_PREFIX = 'ai-lab.quiz-draft.v1.'
export const PROGRESS_RESET_EVENT = 'ai-lab.progress.reset'
// `orders` keeps the shuffled option order, so coming back to a quiz shows the same layout.
type Draft = { signature: string; answers: number[]; checked: boolean; orders?: number[][]; revealed?: boolean }

function isPermutation(order: unknown, length: number): boolean {
  return Array.isArray(order) && order.length === length
    && [...order].sort((a, b) => a - b).every((value, index) => value === index)
}

// Keep answers in this tab while looking up a term or reloading. A changed quiz
// invalidates its draft so an old answer index cannot silently mean a new option.
export function readQuizDraft(chapterId: string, signature: string, optionCounts: number[]): Draft | undefined {
  try {
    const draft = JSON.parse(sessionStorage.getItem(QUIZ_DRAFT_PREFIX + chapterId) ?? 'null')
    if (!draft || draft.signature !== signature || typeof draft.checked !== 'boolean'
      || !Array.isArray(draft.answers) || draft.answers.length !== optionCounts.length
      || !draft.answers.every((answer: unknown, index: number) =>
        typeof answer === 'number' && Number.isInteger(answer) && answer >= -1 && answer < optionCounts[index])
      || (draft.checked && draft.answers.includes(-1))) return undefined
    // An invalid saved order is dropped on its own; the answers are still usable.
    if (draft.orders !== undefined && !(Array.isArray(draft.orders) && draft.orders.length === optionCounts.length
      && draft.orders.every((order: unknown, index: number) => isPermutation(order, optionCounts[index])))) {
      delete draft.orders
    }
    return draft
  } catch { return undefined }
}

export function writeQuizDraft(chapterId: string, draft: Draft): boolean {
  try {
    sessionStorage.setItem(QUIZ_DRAFT_PREFIX + chapterId, JSON.stringify(draft))
    return true
  } catch { return false }
}

export function clearQuizDrafts() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(QUIZ_DRAFT_PREFIX)) sessionStorage.removeItem(key)
    }
  } catch { /* Storage may be blocked. In-memory reset still works. */ }
  window.dispatchEvent(new Event(PROGRESS_RESET_EVENT))
}
