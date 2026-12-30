import { clean } from './cleanData'
import type { LessonFile } from './SourceFile'

export const corpus = clean(true, true).train.map((d) => '파일 src/' + d.file + ' 메모 ' + d.text)
export const requests = ['결제 확인 src/pay.ts', '재시도 확인 src/retry.ts', '대기열 확인 src/queue.ts']
export const log = '⚠️ /결제/東京.ts'
export const samples = [...corpus, ...requests, log]
export const bytes = (text: string) => Array.from(new TextEncoder().encode(text))
type Rule = { left: number; right: number; count: number; id: number }
export function merge(row: number[], r: Rule) {
  const out: number[] = []
  for (let i = 0; i < row.length; i++) {
    if (row[i] === r.left && row[i + 1] === r.right) {
      out.push(r.id)
      i++
    } else out.push(row[i])
  }
  return out
}
export function learn(rows: string[], limit: number) {
  let parts = rows.map(bytes)
  const vocab = Array.from({ length: 256 }, (_, i) => [i])
  const rules: Rule[] = []
  const candidates: Rule[][] = []
  while (rules.length < limit) {
    const pairs = new Map<string, Rule>()
    for (const row of parts)
      for (let i = 0; i + 1 < row.length; i++) {
        const left = row[i],
          right = row[i + 1],
          key = left + ',' + right
        const pair = pairs.get(key) ?? { left, right, count: 0, id: vocab.length }
        pair.count++
        pairs.set(key, pair)
      }
    const ranked = [...pairs.values()].sort((a, b) => b.count - a.count)
    const best = ranked[0]
    if (!best || best.count < 2) break
    candidates.push(ranked.slice(0, 3))
    rules.push(best)
    vocab.push([...vocab[best.left], ...vocab[best.right]])
    parts = parts.map((row) => merge(row, best))
  }
  return { rules, vocab, candidates }
}
export const model = learn(corpus, 20)
export function encode(text: string, n = 20, reverse = false) {
  const rules = model.rules.slice(0, n)
  if (reverse) rules.reverse()
  return rules.reduce(merge, bytes(text))
}
export function restore(ids: number[]) {
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
    new Uint8Array(ids.flatMap((id) => model.vocab[id])),
  )
}
export const hex = (id: number) =>
  model.vocab[id].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')
export function piece(id: number) {
  const data = new Uint8Array(model.vocab[id])
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data).replaceAll(' ', '␣')
  } catch {
    return hex(id)
  }
}
export const plans = [
  '세 건 한 번에',
  '앞 두 건 + 마지막 한 건',
  '첫 한 건 + 뒤 두 건',
  '한 건씩 세 번',
  '경로를 빼고 한 번에',
]
const groups = [[[0, 1, 2]], [[0, 1], [2]], [[0], [1, 2]], [[0], [1], [2]], [[0, 1, 2]]]
export const reserve = 8,
  windowSize = 60
export function assessBatch(plan: number, n = 20) {
  const batches = groups[plan].map((ids) => {
    const text = ids.map((i) => (plan === 4 ? requests[i].split(' src/')[0] : requests[i])).join('\n')
    const length = encode(text, n).length
    const fits = length + reserve <= windowSize
    return {
      ids,
      text,
      length,
      fits,
      chars: Array.from(text).length,
      delivered: fits && plan !== 4 ? ids.length : 0,
    }
  })
  const delivered = batches.reduce((s, b) => s + b.delivered, 0)
  const overflow = batches.filter((b) => !b.fits).length
  const total = batches.reduce((s, b) => s + b.length + reserve, 0)
  return { batches, delivered, overflow, total, pass: delivered === 3 && overflow === 0 }
}
export function bpeFile(step: number, sample: number, reverse: boolean): LessonFile {
  const rules = model.rules.slice(0, step),
    r = rules[step - 1]
  const previous = corpus.map((text) => encode(text, step - 1))
  const input = samples[sample]
  const output = encode(input, step, reverse)
  const arr = JSON.stringify
  const num = (rows: number[][]) => rows.reduce((s, row) => s + row.length, 0)
  const lines = [
    [
      'from collections import Counter',
      '인접한 토큰 쌍의 빈도를 셉니다.',
      '학습 문서 A·B·C 총 ' + corpus.length + '건',
    ],
    [
      'train = ' + arr(corpus),
      'clean.py가 남긴 학습 문서만 파일 경로와 메모 형식으로 묶었습니다. 평가용 G·H는 제외합니다.',
      corpus.join(' / '),
    ],
    [
      'rows = [list(t.encode("utf-8")) for t in train]',
      '각 문서를 별도의 바이트 ID 목록으로 시작합니다.',
      '병합 전 ' + corpus.map((t) => bytes(t).length).join(' · ') + '개',
    ],
    [
      'def merge(row, pair, new):',
      '지정한 쌍을 한 행에서 왼쪽부터 찾아 겹치지 않는 모든 위치를 새 ID로 바꿉니다.',
      r.left + ' + ' + r.right + ' → ' + r.id,
    ],
    [
      '    out, i = [], 0',
      '출력 목록을 비우고 왼쪽 끝에서 시작합니다.',
      '현재 회차의 A · ' + previous[0].length + '개에서 시작',
    ],
    [
      '    while i < len(row):',
      '행의 끝을 넘기지 않고 확인합니다.',
      'A에서 읽을 ID 수 ' + previous[0].length,
    ],
    [
      '        hit = tuple(row[i:i+2]) == pair',
      '현재 위치부터 두 ID가 병합 대상인지 확인합니다.',
      '찾을 쌍 (' + r.left + ', ' + r.right + ')',
    ],
    [
      '        out.append(new if hit else row[i])',
      '일치하면 새 ID 하나를 넣고 나머지는 원래 ID를 보존합니다.',
      r.id + ' · ' + piece(r.id),
    ],
    [
      '        i += 2 if hit else 1',
      '병합한 두 칸을 모두 지나가므로 같은 칸을 두 번 합치지 않습니다.',
      r.left + ' 다음이 ' + r.right + '이면 두 칸 이동',
    ],
    [
      '    return out',
      '병합을 마친 한 행을 반환합니다.',
      'A의 병합 결과 ' + merge(previous[0], r).length + '개',
    ],
    ['rules = []', '훈련에서 정한 병합 순서를 보관합니다.', '이번 설정은 ' + step + '회까지 기록'],
    [
      'for new in range(256, ' + (256 + step) + '):',
      '바이트 ID 0~255 다음부터 새 ID를 붙입니다. 입력은 20회까지 반복 쌍이 있는 고정 자료입니다.',
      '마지막 ID ' + r.id,
    ],
    [
      '    freq = Counter(p for row in rows for p in zip(row, row[1:]))',
      '문서 경계를 넘지 않고 옆에 있는 두 ID를 셉니다.',
      num(previous) - previous.length + '개 위치 검사',
    ],
    [
      '    pair = freq.most_common(1)[0][0]',
      '가장 자주 나온 쌍을 고릅니다. 동률이면 먼저 관찰한 쌍입니다.',
      '(' + r.left + ', ' + r.right + ') · ' + r.count + '회',
    ],
    ['    rules.append((pair, new))', '쌍과 새 ID를 순서대로 저장합니다.', step + '번째 규칙 → ' + r.id],
    [
      '    rows = [merge(row, pair, new) for row in rows]',
      '병합한 결과를 다음 빈도 계산에 사용합니다.',
      num(previous) + ' → ' + num(previous.map((row) => merge(row, r))) + '개',
    ],
    [
      'ids = list(' + arr(input) + '.encode("utf-8"))',
      '새 입력은 학습 때처럼 UTF-8 바이트에서 시작합니다.',
      input + ' · ' + bytes(input).length + '바이트',
    ],
    [
      reverse ? 'for pair, new in reversed(rules):' : 'for pair, new in rules:',
      reverse
        ? '마지막 규칙부터 거꾸로 꺼냅니다. 필요한 중간 ID가 아직 만들어지지 않아 병합 기회를 놓칠 수 있습니다.'
        : '학습 순서대로 규칙을 꺼냅니다. 앞에서 만든 중간 ID를 다음 규칙이 읽을 수 있습니다.',
      (reverse ? '역순 · ' : '정순 · ') + (reverse ? r.id : 256) + '부터 적용',
    ],
    [
      '    ids = merge(ids, pair, new)',
      '현재 규칙 한 개로 ids를 갱신합니다. 아래 길이는 선택한 규칙 전체를 적용하기 전과 후입니다.',
      bytes(input).length + ' → ' + output.length + '토큰',
    ],
    ['print(ids)', '모델에 보낼 토큰 ID를 출력합니다.', arr(output)],
  ]
  return {
    name: 'bpe.py',
    role: '빈도 집계와 병합 규칙 적용',
    description:
      'clean.py의 학습용 A·B·C로만 어휘를 만들고 선택한 문자열을 토큰 ID로 바꿉니다. 4~16행은 마지막 학습 회차, 17행부터는 새 입력의 처리 결과입니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
