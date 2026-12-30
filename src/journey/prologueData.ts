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
