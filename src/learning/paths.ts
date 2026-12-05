export type LearningPath = {
  id: string
  label: string
  title: string
  outcome: string
  note: string
  chapters: string[]
}

// These are suggested sequences, never prerequisites that lock another chapter.
export const learningPaths: LearningPath[] = [
  {
    id: 'foundations',
    label: 'AI가 처음이에요',
    title: '기초부터 전체 흐름까지',
    outcome: '전기 신호가 계산이 되고, 다음 단어를 만드는 과정을 연결해요.',
    note: '배경지식 없이 시작할 수 있어요. 처음 세 장을 읽은 뒤 같은 경로로 이어가세요.',
    chapters: ['intro', 'transistor', 'logic-gate', 'cpu-gpu', 'memory', 'matmul', 'precision', 'neuron', 'training', 'transformer', 'tokenizer', 'embedding', 'attention', 'mlp', 'sampling', 'full', 'local-llm'],
  },
  {
    id: 'llm',
    label: 'LLM의 원리가 궁금해요',
    title: '문장에서 다음 토큰까지',
    outcome: '문장이 숫자가 되고, 문맥을 반영해 다음 토큰을 고르는 과정을 이해해요.',
    note: '뉴런으로 계산의 감각을 익히고 문장 처리로 들어가요. 학습과 전체 구조는 뒤에서 연결해요.',
    chapters: ['neuron', 'tokenizer', 'embedding', 'attention', 'mlp', 'sampling', 'training', 'transformer', 'full', 'reliability'],
  },
  {
    id: 'applied',
    label: '업무에 활용하고 싶어요',
    title: '요청 작성부터 안전한 운영까지',
    outcome: '요청을 명확히 쓰고, 근거와 평가를 갖춘 업무 흐름을 설계해요.',
    note: '하드웨어 과정을 먼저 마치지 않아도 시작할 수 있어요. 필요한 원리는 복습 링크로 연결해요.',
    chapters: ['prompt-spec', 'prompt-evaluation', 'context-design', 'reliability', 'korean-rag', 'model-adaptation', 'multimodal', 'harness-basics', 'tool-workflows', 'agent-loop', 'harness-permissions', 'prompt-injection', 'llm-operations', 'harness-engineering'],
  },
  {
    id: 'harness',
    label: 'AI에게 실제 일을 맡기고 싶어요',
    title: '하네스로 실제 일 맡기기',
    outcome: 'AI의 제안이 승인과 실행, 결과 확인을 거쳐 실제 작업이 되는 과정을 설계해요.',
    note: '코드를 몰라도 회의 공지를 저장하는 예시부터 시작할 수 있어요. 도구 실행, 반복과 기억, 권한과 승인, 복구와 검증으로 이어져요.',
    chapters: ['harness-basics', 'tool-workflows', 'agent-loop', 'harness-permissions', 'harness-engineering'],
  },
]

export function nextInPath(path: LearningPath, chapterId: string): string | undefined {
  const index = path.chapters.indexOf(chapterId)
  return index < 0 ? undefined : path.chapters[index + 1]
}

export function pathProgress(path: LearningPath, understood: ReadonlySet<string>, quizIds: ReadonlySet<string>) {
  const assessed = path.chapters.filter(id => quizIds.has(id))
  return { passed: assessed.filter(id => understood.has(id)).length, total: assessed.length }
}
