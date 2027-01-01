import { requestGuide as guide } from './lessons/part1'
import { lessons } from './lessons'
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
  ['로그인 장애와 요청 ID 게이트웨이 제한 인증 응답은 3초', 'r17 인증 실패 로그'],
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
export function urls(id: string) {
  if (id === 'delegation') return routes
  return {
    chapter: '#course/chapter/' + id,
    reference: '#course/reference/' + id,
    experiment: '#course/experiment/' + id,
  }
}
export function published(id: string) {
  return id === 'delegation' || Object.hasOwn(lessons, id)
}
export function lessonRoute(hash: string) {
  const [, kind, slug, anchor, ...rest] = hash.split('/')
  const id = kind === 'reference' && slug === 'context' ? 'delegation' : slug
  if (!hash.startsWith('#course/') || !id || !published(id) || rest.length) return
  const links = urls(id)
  if (
    hash === links.reference ||
    hash === links.experiment ||
    hash === links.chapter ||
    (kind === 'chapter' && anchor && (anchor === 'start' || /^[1-6]$/.test(anchor)))
  )
    return id
}
const extra = chapters.flatMap((c) => {
  const lesson = lessons[c.id]
  if (!lesson) return []
  const paths = urls(c.id)
  const label = c.number + '장 · '
  const titles = [
    lesson.caseTitle,
    lesson.prediction,
    lesson.concept,
    lesson.steps.map((s) => s.title).join(' → '),
    lesson.trials.map((t) => t.name).join(' / '),
    lesson.nextCase,
  ]
  const keywords = [
    [lesson.situation, ...(lesson.scene ?? []).map(({ text }) => text),
      lesson.comparison?.result, lesson.comparison?.question].join(' '),
    lesson.comparison
      ? [lesson.comparison.scenario, lesson.comparison.prompt, lesson.comparison.code,
          lesson.comparison.takeaway, ...lesson.trials.map(t => t.name)].join(' ')
      : lesson.prediction,
    [lesson.mechanism, ...(lesson.details ?? []), lesson.limit].join(' '),
    lesson.steps.map((s) => s.code).join(' '),
    lesson.decision,
    lesson.application,
  ]
  if (lesson.followup) {
    const { question, prompt, reply, example } = lesson.followup
    titles[1] = question
    titles[4] = lesson.followup.lab
    titles[3] = lesson.steps[0].title + '부터 ' + lesson.steps.at(-1)!.title + '까지'
    keywords[1] = [lesson.prediction, prompt, reply, lesson.followup.bridge].join(' ')
    keywords[2] += ' ' + lesson.steps.map(s => s.value).join(' ')
    keywords[3] += ' ' + lesson.steps.map(s => s.note).join(' ')
    keywords[4] += ' ' + [lesson.reversal, ...lesson.trials.map(t => t.name), ...lesson.trials.map(t => t.output + ' ' + t.check)].join(' ')
    keywords[5] += ' ' + example
  }
  if (c.id === 'request') {
    titles[3] = guide.codeTitle
    titles[4] = guide.labTitle
    keywords[2] += ' ' + guide.ledger
    keywords[3] += ' ' + [guide.codeLead, guide.codeNote, '960토큰 차이', '원래 요청'].join(' ')
    keywords[4] += ' ' + [guide.labLead, guide.prompt, guide.response, lesson.reversal,
      ...lesson.trials.map(t => t.name)].join(' ')
    keywords[5] += ' ' + [guide.batchPrompt, guide.batchReply, guide.close, '정산 실행 기록'].join(' ')
  }
  return [
    ...sections.map((s, i) => ({
      title: titles[i],
      keywords: keywords[i],
      label: label + s,
      href: paths.chapter + '/' + (i + 1),
      part: c.part,
    })),
    {
      title: lesson.concept,
      keywords: c.principles,
      label: label + '원리 참고서',
      href: paths.reference,
      part: c.part,
    },
    { title: c.question, keywords: titles[4], label: label + '실험실', href: paths.experiment, part: c.part },
  ]
})
const existing = [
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
const resources = [...existing.map((item) => ({ ...item, part: 6 })), ...extra]
export function chapterSection(hash: string) {
  return hash.endsWith('/start') ? -2 : Number(hash.split('/')[3] ?? 0) - 1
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
export function findResources(query: string, part = 0) {
  const term = normalize(query)
  if (!term) return []
  return resources.filter(
    (item) =>
      (!part || part === item.part) &&
      normalize([item.title, item.label, item.keywords].join(' ')).includes(term),
  )
}
export function jump(id: string) {
  const element = document.getElementById(id)
  element?.focus({ preventScroll: true })
  element?.scrollIntoView()
}
