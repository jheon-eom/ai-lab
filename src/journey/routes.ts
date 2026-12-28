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
] as const
export const url = (i: number) => '#lab/' + routes[i]
export function getScene() {
  return location.hash ? routes.findIndex((_, i) => url(i) === location.hash) : 0
}

export function chapterAt(scene: number) {
  const first = routes.indexOf('day-one')
  const second = routes.indexOf('trigram')
  const third = routes.indexOf('sampling')
  if (scene < first) return { label: '00　프롤로그', start: 0, end: first }
  if (scene < second) return { label: '01　첫 언어 모델', start: first, end: second }
  if (scene < third) return { label: '02　두 토큰의 문맥', start: second, end: third }
  const fourth = routes.indexOf('evaluation')
  if (scene < fourth) return { label: '03　샘플링', start: third, end: fourth }
  const fifth = routes.indexOf('neuron')
  if (scene < fifth) return { label: '04　모델 평가', start: fourth, end: fifth }
  const sixth = routes.indexOf('matrix')
  if (scene < sixth) return { label: '05　뉴런', start: fifth, end: sixth }
  return { label: '06　벡터와 행렬', start: sixth, end: routes.length }
}
