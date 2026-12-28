const candidates = [
  '메모 검색에 날짜 필터를 추가했습니다.',
  '메모 검색에 날짜 필터를 추가했습니다.',
  '메모 검색에 음성 입력을 추가했습니다.',
  '날짜로 메모 검색 결과를 좁혀보세요.',
]
export const request = '메모 검색 날짜 필터 추가'

export const count = (text: string) => text.split(' ').length
export function generate(strategy: number) {
  const lines: string[] = []
  const maxCalls = [1, 2, 3, 4, 4, 0][strategy]
  for (const text of candidates.slice(0, maxCalls)) {
    const repeated = lines.includes(text)
    lines.push(text)
    if (strategy === 4 && repeated) break
  }
  const unique = [...new Set(lines)]
  const valid = unique.filter((text) => !text.includes('음성'))
  const input = lines.length * count(request)
  const output = lines.reduce((sum, line) => sum + count(line), 0)
  return { lines, valid, input, output, duplicates: lines.length - unique.length, errors: unique.length - valid.length }
}
