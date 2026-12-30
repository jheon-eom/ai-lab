import { workshopSteps } from './workshops'
export const routes = [
  'start',
  'report',
  'trace',
  'day-one',
  'predict',
  'bigram',
  'compare',
  'context',
  'trigram',
  'trigram-code',
  'trigram-compare',
  'unseen',
  'sampling',
  'sampling-code',
  'sampling-compare',
  'sampling-budget',
  'evaluation',
  'evaluation-code',
  'evaluation-compare',
  'evaluation-release',
  'neuron',
  'neuron-code',
  'neuron-weights',
  'neuron-check',
  'matrix',
  'matrix-rows',
  'matrix-code',
  'matrix-parallel',
  'mlp',
  'mlp-hidden',
  'mlp-code',
  'mlp-check',
  'embedding',
  'embedding-table',
  'embedding-code',
  'embedding-check',
  'softmax',
  'softmax-code',
  'softmax-sample',
  'softmax-loss',
  'backprop',
  'backprop-gradient',
  'backprop-code',
  'backprop-check',
  'optimizer',
  'optimizer-adam',
  'optimizer-code',
  'optimizer-check',
  'language',
  'language-code',
  'language-compare',
  'language-check',
  'rnn',
  'rnn-state',
  'rnn-code',
  'rnn-check',
  'qkv',
  'qkv-project',
  'qkv-code',
  'qkv-check',
  'attention',
  'attention-weights',
  'attention-code',
  'attention-check',
  'mask',
  'mask-grid',
  'mask-code',
  'mask-check',
  'heads',
  'heads-split',
  'heads-code',
  'heads-check',
  'position',
  'position-vectors',
  'position-code',
  'position-check',
  'block',
  'block-path',
  'block-code',
  'block-check',
  'decoder',
  'decoder-step',
  'decoder-code',
  'decoder-check',
  'clean',
  'clean-filter',
  'clean-code',
  'clean-check',
  'bpe',
  'bpe-merge',
  'bpe-code',
  'bpe-check',
  ...workshopSteps.map((s) => s.route),
] as const
export const url = (i: number) => '#lab/' + routes[i]
export function getScene(hash: string) {
  return hash ? routes.findIndex((_, i) => url(i) === hash) : 0
}

// A curriculum chapter may contain more than one playable development task.
export const lessons = [
  { route: 'start', chapter: 1, label: '00　프롤로그', title: '프롤로그 · 다음 토큰 예측' },
  { route: 'day-one', chapter: 2, label: '01　첫 언어 모델', title: 'Bigram 자동 완성' },
  { route: 'trigram', chapter: 2, label: '02　두 토큰의 문맥', title: '시간에 따라 달라지는 추천' },
  { route: 'sampling', chapter: 3, label: '03　샘플링', title: '샘플링으로 초안 만들기' },
  { route: 'evaluation', chapter: 3, label: '04　모델 평가', title: '자동 완성 평가하기' },
  { route: 'neuron', chapter: 4, label: '05　뉴런', title: '뉴런 하나로 추천 조정하기' },
  { route: 'matrix', chapter: 4, label: '06　벡터와 행렬', title: '벡터와 행렬로 세 후보 계산하기' },
  { route: 'mlp', chapter: 5, label: '07　활성화 함수와 MLP', title: '활성화 함수와 MLP로 추천하기' },
  { route: 'embedding', chapter: 5, label: '08　임베딩', title: '토큰 임베딩으로 다음 단어 추천하기' },
  { route: 'softmax', chapter: 5, label: '09　Softmax', title: 'Softmax로 다음 단어 확률 계산하기' },
  {
    route: 'backprop',
    chapter: 6,
    label: '10　순전파와 역전파',
    title: '순전파와 역전파로 추천 가중치 조정하기',
  },
  { route: 'optimizer', chapter: 6, label: '11　최적화', title: '메모장 추천기의 학습 설정 고르기' },
  { route: 'language', chapter: 6, label: '12　신경망 언어 모델', title: '메모장에 신경망 언어 모델 연결하기' },
  { route: 'rnn', chapter: 7, label: '13　RNN', title: 'RNN으로 메모의 앞 문장 기억하기' },
  { route: 'qkv', chapter: 7, label: '14　Q·K·V', title: 'Q·K·V로 메모의 근거 찾기' },
  { route: 'attention', chapter: 7, label: '15　Self-Attention', title: 'Self-Attention으로 메모의 단서 모으기' },
  { route: 'mask', chapter: 8, label: '16　인과 마스크', title: '인과 마스크로 미래 단어 가리기' },
  { route: 'heads', chapter: 8, label: '17　멀티 헤드 어텐션', title: '멀티 헤드 어텐션으로 두 근거 결합하기' },
  { route: 'position', chapter: 8, label: '18　위치 정보와 RoPE', title: '위치 정보와 RoPE로 기록 순서 읽기' },
  { route: 'block', chapter: 8, label: '19　Transformer 블록', title: 'Transformer 블록으로 운영 메모 요약하기' },
  { route: 'decoder', chapter: 8, label: '20　디코더', title: '디코더로 운영 메모 한 토큰씩 생성하기' },
  { route: 'clean', chapter: 9, label: '21　데이터 정제', title: '데이터 정제로 파일 추천기 평가하기' },
  { route: 'bpe', chapter: 9, label: '22　BPE 토큰화', title: 'BPE로 메모와 코드의 토큰 수 계산하기' },
  ...workshopSteps
    .filter((s) => s.i === 0)
    .map(({ chapter, lab, title, index }) => ({
      route: lab.id, chapter, title, label: (index + 23) + '　' + lab.label,
    })),
] as const

export function chapterAt(scene: number) {
  const next = lessons.findIndex((lesson) => routes.indexOf(lesson.route) > scene)
  const lesson = lessons[next < 0 ? lessons.length - 1 : next - 1]
  return {
    ...lesson,
    start: routes.indexOf(lesson.route),
    end: next < 0 ? routes.length : routes.indexOf(lessons[next].route),
  }
}

export function roadmapUrl(chapter: number, scene: number | null) {
  return '#lab/roadmap/' + String(chapter).padStart(2, '0') + (scene === null ? '' : '?from=' + routes[scene])
}

export function parseRoadmap(hash: string) {
  const match = /^#lab\/roadmap(?:\/(\d{1,2}))?(?:\?(.*))?$/.exec(hash)
  if (!match) return null
  const from = new URLSearchParams(match[2]).get('from')
  const index = routes.findIndex((route) => route === from)
  return { chapter: Number(match[1] ?? 1), origin: index < 0 ? null : index }
}
