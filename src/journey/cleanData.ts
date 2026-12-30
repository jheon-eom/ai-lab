import type { LessonFile } from './SourceFile'

export const docs = [
  { id: 'A', source: '팀 위키', original: 'pay', text: '결제 응답 확인', file: 'pay.ts' },
  { id: 'B', source: '팀 위키', original: 'retry', text: '재시도 횟수 설정', file: 'retry.ts' },
  { id: 'C', source: '팀 코드', original: 'queue', text: '대기열 사용률 조회', file: 'queue.ts' },
  { id: 'D', source: '팀 위키', original: 'pay', text: '결제 응답 확인', file: 'pay.ts' },
  { id: 'E', source: '팀 코드', original: 'retry', text: '재시도 횟수 설정 // 사본', file: 'retry.ts' },
  { id: 'F', source: '외부 게시판', original: 'logs', text: '로그 보관 기간', file: 'logs.ts' },
  { id: 'G', source: '팀 코드', original: 'session', text: '세션 만료 처리', file: 'session.ts' },
  { id: 'H', source: '팀 위키', original: 'refund', text: '환불 예외 확인', file: 'refund.ts' },
]
export type Doc = (typeof docs)[number]
const answers = ['pay.ts', 'retry.ts', 'logs.ts', 'session.ts', 'pay.ts']
export const allowed = ['팀 위키', '팀 코드']
export const candidates = docs.slice(3)
export const strategies = [
  '뒤 다섯 건 전부',
  '허용 출처만',
  '학습 원본의 사본만 제외',
  '허용 출처와 원본 모두 검사',
]
export const listIds = (rows: Doc[]) => rows.map((r) => r.id).join(' · ') || '없음'
export const approved = (d: Doc) => allowed.includes(d.source)
export function clean(filter: boolean, dedup: boolean) {
  const kept: Doc[] = []
  const trace = docs.map((doc) => {
    const first = kept.find((d) => d.original === doc.original)
    const denied = filter && !approved(doc)
    const duplicate = dedup && !!first
    const reason = denied
      ? '출처 제외'
      : duplicate
        ? first!.id + '의 사본 제외'
        : kept.length < 3
          ? '학습'
          : '평가'
    if (!denied && !duplicate) kept.push(doc)
    return { doc, first, reason }
  })
  const train = kept.slice(0, 3),
    test = kept.slice(3)
  return { filter, dedup, kept, trace, train, test }
}
export function review(ids: string[]) {
  const train = docs.slice(0, 3)
  const rows = candidates.flatMap((d, i) => {
    if (!ids.includes(d.id)) return []
    const copy = train.find((item) => item.original === d.original)
    const valid = approved(d) && !copy
    return [{ ...d, copy, valid, prediction: answers[i], correct: d.file === answers[i] }]
  })
  const valid = rows.filter((r) => r.valid)
  const risks = rows.length - valid.length
  const hits = rows.filter((r) => r.correct).length
  const missing = candidates.filter(
    (d) => approved(d) && !train.some((t) => t.original === d.original) && !ids.includes(d.id),
  )
  const errors = risks + missing.length
  return { rows, valid, risks, hits, missing, errors, pass: errors === 0, tokens: rows.length * 6 }
}
export const firstIds = (i: number) => clean(!!(i & 1), !!(i & 2)).test.map((d) => d.id)
export function cleanFiles(run: ReturnType<typeof clean>, index: number): LessonFile[] {
  const { filter, dedup, trace, train, test, kept } = run
  const { doc, first, reason } = trace[index]
  const prefix = trace.slice(0, index).filter((r) => r.reason === '학습' || r.reason === '평가')
  const before = prefix.map((r) => r.doc)
  const passed = filter && !approved(doc) ? '출처 검사에서 이미 제외' : null
  const keptNow = kept.includes(doc)
  const lines = [
    [
      'import json',
      '한 줄에 문서 하나가 담긴 JSONL 파일을 읽습니다.',
      docs.length + '행 중 ' + doc.id + ' 선택',
    ],
    [
      'allowed = {"팀 위키", "팀 코드"}',
      '실습에서 학습과 평가에 모두 쓸 수 있다고 확인한 출처입니다.',
      doc.source + ' · ' + (approved(doc) ? '허용' : '범위 미확인'),
    ],
    [
      'seen = set()',
      '이미 남긴 원본 번호를 모을 빈 집합을 만듭니다.',
      '시작은 빈 집합 · ' +
        doc.id +
        ' 직전 원본 ' +
        ([...new Set(before.map((d) => d.original))].join(', ') || '없음'),
    ],
    ['kept = []', '분할하기 전에 통과한 문서를 순서대로 저장합니다.', doc.id + ' 직전 · ' + listIds(before)],
    [
      'with open("notes.jsonl", encoding="utf-8") as f:',
      '같은 폴더의 한국어 메모를 엽니다.',
      'notes.jsonl · ' + (index + 1) + '행',
    ],
    ['    for line in f:', '파일의 처음부터 끝까지 한 행씩 봅니다.', doc.id + ' · ' + doc.text],
    [
      '        d = json.loads(line)',
      '문자열에서 출처와 원본 번호를 꺼낼 수 있게 변환합니다.',
      doc.id + ' · ' + doc.source + ' · ' + doc.original,
    ],
    [
      filter ? '        if d["source"] not in allowed:' : '        if False:',
      filter
        ? '출처가 allowed에 없으면 조건이 참이 되어 다음 행에서 제외합니다.'
        : '조건을 False로 고정해 출처를 검사하지 않습니다. 허용되지 않은 행도 중복 검사로 넘어갑니다.',
      filter ? doc.source + ' → ' + (!approved(doc) ? 'True' : 'False') : '출처 검사 생략',
    ],
    [
      '            continue',
      '범위가 확인되지 않은 자료는 원본 번호를 등록하기 전에 건너뜁니다.',
      reason === '출처 제외' ? doc.id + ' 제외' : '실행하지 않음',
    ],
    [
      dedup ? '        if d["original"] in seen:' : '        if False:',
      dedup
        ? '현재 original이 seen에 있으면 본문이 달라도 같은 원본의 사본으로 봅니다.'
        : '조건을 False로 고정해 이미 등록한 원본의 사본도 통과시킵니다.',
      passed ??
        (!dedup
          ? '원본 검사 생략'
          : doc.original + ' → ' + (first ? 'True · ' + first.id + '에서 확인' : 'False')),
    ],
    [
      '            continue',
      '먼저 통과한 대표 한 건을 남기고 사본은 넘깁니다.',
      passed ?? (first && dedup ? reason : '실행하지 않음'),
    ],
    [
      '        seen.add(d["original"])',
      '통과한 문서의 원본 번호를 다음 행에서도 기억합니다.',
      keptNow ? doc.original + ' 등록' : doc.id + ' 건너뜀',
    ],
    [
      '        kept.append(d)',
      '사용할 문서만 분할 전 목록에 추가합니다.',
      doc.id +
        (keptNow ? ' 추가 후 · ' : ' 처리 직후 · 추가하지 않음 · ') +
        listIds(keptNow ? [...before, doc] : before),
    ],
    [
      'train, test = kept[:3], kept[3:]',
      '전체 정제가 끝난 뒤 앞 세 건을 학습용으로, 나머지를 평가용으로 나눕니다.',
      '학습 ' + listIds(train) + ' / 평가 ' + listIds(test),
    ],
    [
      'print([d["id"] for d in test])',
      '평가기에 넘길 문서 ID만 출력합니다. 정답 파일명은 채점할 때만 씁니다.',
      listIds(test),
    ],
  ]
  return [
    {
      name: 'notes.jsonl',
      role: '출처와 원본 대장',
      description:
        '행을 선택하면 clean.py에서 같은 문서를 추적합니다. id는 개별 행, original은 복사해도 같은 원본 번호입니다. clean.py가 출처와 원본을 검사합니다. text는 질문, file은 채점용 정답입니다.',
      lines: trace.map(({ doc: d, first: f, reason: why }) => ({
        text: JSON.stringify(d),
        meaning:
          d.source +
          ' · ' +
          (approved(d) ? '사용 허용' : '사용 범위 미확인') +
          ' · ' +
          (f ? f.id + '와 같은 원본' : '처음 보는 원본'),
        example: d.id + ' → ' + why + ' · 정답 ' + d.file,
      })),
    },
    {
      name: 'clean.py',
      role: '출처 검사와 중복 제거',
      description:
        'notes.jsonl에서 선택한 출처·중복 검사만 적용하고 남은 문서를 학습·평가 목록으로 나눕니다. 5~13행은 위에서 선택한 문서, 마지막 두 행은 전체 처리 결과입니다.',
      lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
    },
  ]
}
