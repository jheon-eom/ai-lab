import { chapters } from './catalog'

export const routes = {
  chapter: '#course/chapter/delegation',
  reference: '#course/reference/context',
  experiment: '#course/experiment/delegation',
  catalog: '#course/catalog',
  home: '#course',
}
export const sections = ['문제 발견', '가설 설정', '내부 원리', '구현 이해', '비교 실험', '실무 적용']
export const readingTargets = [
  ['로그인 장애와 요청 ID', 'r17 인증 실패 로그'],
  ['직접 조사와 위임의 차이', '시간 분배 가설'],
  ['요청 ID를 빼면 잃는 정보', '요약 누락 컨텍스트 r18'],
  ['보고서를 합치는 코드', 'Python gather 재현 입력'],
  ['토큰과 시간 비교', '비용 메인 점유 병렬 순차'],
  ['API 100개를 바꾸는 전략', '마이그레이션 자동화'],
].map(([title, keywords], index) => ({
  title,
  keywords: sections[index] + ' ' + keywords,
  label: '23장 · ' + sections[index],
  href: routes.chapter + '/' + (index + 1),
}))
export const resources = [
  ...readingTargets,
  {
    title: '컨텍스트는 어디에 남을까?',
    keywords: 'context 누적 토큰',
    label: '원리 참고서',
    href: routes.reference,
  },
  {
    title: '병렬 실행은 얼마나 빠를까?',
    keywords: '시간 서브 에이전트 토큰 실험 위임',
    label: '실험실',
    href: routes.experiment,
  },
]
export function chapterSection(hash: string) {
  return readingTargets.findIndex((t) => t.href === hash)
}
export function isLesson(hash: string) {
  return (
    hash === routes.chapter ||
    hash === routes.reference ||
    hash === routes.experiment ||
    chapterSection(hash) >= 0
  )
}
export const normalize = (value: string) => value.toLowerCase().replace(/[\s-]/g, '')
export function findChapters(query: string, part = 0) {
  const term = normalize(query)
  return chapters.filter(
    (c) =>
      (!part || part === c.part) &&
      normalize(
        [c.number + '장', c.title, c.question, c.principles, c.keywords, c.task, c.insight].join(' '),
      ).includes(term),
  )
}
export function findResources(query: string) {
  const term = normalize(query)
  return resources.filter((item) =>
    normalize([item.title, item.label, item.keywords].join(' ')).includes(term),
  )
}
export function jump(id: string) {
  const element = document.getElementById(id)
  element?.focus({ preventScroll: true })
  element?.scrollIntoView()
}
