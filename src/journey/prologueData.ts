import type { Start } from './Prologue'

// Each row is a small, illustrative distribution, not a live model response.
// After the learner chooses the first token, the replay follows the first candidate.
type Candidates = [string, number][]
export const first: Candidates = [
  ['우산', 68],
  ['방수', 21],
  ['여벌', 11],
]
export const paths: Record<Start, Candidates[]> = {
  우산: [
    [
      ['을', 82],
      ['과', 11],
      ['은', 7],
    ],
    [
      [' 꼭', 60],
      [' 미리', 25],
      [' 하나', 15],
    ],
    [
      [' 챙기세요.', 75],
      [' 가져가세요.', 15],
      [' 준비하세요.', 10],
    ],
  ],
  방수: [
    [
      [' 신발', 61],
      [' 가방', 23],
      [' 재킷', 16],
    ],
    [
      ['을', 76],
      ['이', 14],
      ['과', 10],
    ],
    [
      [' 신으세요.', 55],
      [' 준비하세요.', 32],
      [' 챙기세요.', 13],
    ],
  ],
  여벌: [
    [
      [' 양말', 58],
      ['의', 30],
      [' 옷', 12],
    ],
    [
      ['을', 64],
      ['도', 23],
      ['이', 13],
    ],
    [
      [' 챙기세요.', 72],
      [' 준비하세요.', 18],
      [' 가져가세요.', 10],
    ],
  ],
}

export const valid = (source: number) => source === 3
export const check = (source: number) =>
  ['근거 없음', '날짜 불일치', '출처 확인 불가', '날짜·지역·출처 일치'][source]
export function commuteRun({ strategy, source }: { strategy: number; source: number }) {
  if (strategy === 2) return { text: '담당자 확인 대기 중 · 안내 미완료', risk: 0, input: 0, output: 0 }
  const confirmed = valid(source)
  const risk = !confirmed && strategy === 0 ? 1 : 0
  return {
    text: confirmed
      ? '제공된 예보센터 자료에 따르면 오늘 서울 08시 비 예보가 있습니다. 우산을 챙기세요.'
      : risk
        ? '오늘 폭우가 내립니다. 우산을 챙기세요.'
        : '예보는 확인하지 못했어요. 비가 많이 온다면 우산을 챙기세요.',
    risk,
    input: (strategy ? 32 : 20) + (source ? 14 : 0),
    output: confirmed ? 26 : risk ? 12 : 21,
  }
}
