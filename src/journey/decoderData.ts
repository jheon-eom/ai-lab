import { lastBlock, vec, fmtBlock } from './blockData'
import type { LessonFile } from './SourceFile'
export const vocab = ['대기열', '응답', '응답 190ms', '대기열 92%', '대기열만 경고', '<끝>']
export const versions = ['예시 투영', '무작위 초기 투영', '입력 갱신 제거']
export const limits = ['1토큰 제한', '2토큰 제한', '3토큰 제한', '자유 생성 · 종료까지']
const embedding = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 2],
  [-2, 0, 0],
  [0, -2, 0],
  [0, 0, 0],
]
const demo = [
  [0, 0, 2, 0, -2, 0],
  [0, 0, 1, 0, 0, -2],
  [0, 0, 0, 2, 0, 0],
]
// np.random.default_rng(0).normal(size=(3,6)).round(2)
const initial = [
  [0.13, -0.13, 0.64, 0.1, -0.54, 0.36],
  [1.3, 0.95, -0.7, -1.27, -0.62, 0.04],
  [-2.33, -0.22, -1.25, -0.73, -0.54, -0.32],
]
export const nameIds = (ids: number[]) => ids.map((i) => vocab[i]).join(' → ')
export function decode(mode: number, limit = 6) {
  const w = mode === 1 ? initial : demo
  const ids = [0, 1],
    generated: number[] = []
  const frames = []
  for (let i = 0; i < limit; i++) {
    const x = ids.map((id) => embedding[id])
    const block = lastBlock(x)
    const logits = vocab.map((_, j) => block.y.reduce((sum, n, k) => sum + n * w[k][j], 0))
    const next = logits.indexOf(Math.max(...logits))
    const e = logits.map((n) => Math.exp(n - Math.max(...logits)))
    const total = e.reduce((s, n) => s + n, 0)
    const probs = e.map((n) => n / total)
    const before = [...ids]
    generated.push(next)
    if (next !== 5 && mode !== 2) ids.push(next)
    frames.push({ before, after: [...ids], block, logits, probs, next, output: [...generated] })
    if (next === 5) break
  }
  const ended = generated.at(-1) === 5
  const hits = [2, 3, 4].filter((id) => generated.includes(id)).length
  return {
    mode,
    limit,
    w,
    frames,
    generated,
    ended,
    hits,
    pass: ended && hits === 3 && generated.length <= 4,
  }
}
export const memoRun = (choice: number) => decode(0, [1, 2, 3, 6][choice])
export function decoderFile(run: ReturnType<typeof decode>, index: number): LessonFile {
  const { mode, w, frames } = run
  const { before, after, block: b, logits, next, output } = frames[index]
  const arr = JSON.stringify
  const lines = [
    ['import numpy as np', '벡터와 행렬을 다룹니다.', versions[mode]],
    [
      'words = ' + arr(vocab),
      '어휘 순서가 토큰 ID입니다. 공백이 들어간 문구도 여기서는 한 토큰입니다.',
      vocab.map((t, i) => i + ' ' + t).join(' / '),
    ],
    [
      'E = np.array(' + arr(embedding) + ', float)',
      '어휘 6개에 세 좌표씩 지정한 임베딩 표입니다.',
      '현재 마지막 입력 ' + vocab[before.at(-1)!] + ' → ' + vec(b.x.at(-1)!),
    ],
    [
      'W = np.array(' + arr(w) + ', float)',
      '세 좌표를 어휘 여섯 개의 점수로 바꾸는 출력 행렬입니다.',
      versions[mode] + ' · 선택 열 ' + next + ' → ' + vec(w.map((row) => row[next])),
    ],
    [
      'def ln(t):',
      'block.py와 같은 LayerNorm을 사용합니다.',
      '입력 ' + before.length + '행, 행마다 3개 좌표',
    ],
    [
      '    c = t - t.mean(axis=-1, keepdims=True)',
      '각 토큰의 세 좌표에서 그 행의 평균을 뺍니다.',
      '마지막 입력 평균 ' + fmtBlock(b.x.at(-1)!.reduce((a, v) => a + v, 0) / 3),
    ],
    [
      '    return c / np.sqrt((c*c).mean(axis=-1, keepdims=True) + 1e-5)',
      '토큰별로 분산을 이용해 정규화합니다.',
      '마지막 입력 정규화 ' + vec(b.z.at(-1)!),
    ],
    [
      'def block(X):',
      '19번 실습의 C 버전을 길이가 늘어나는 입력에 적용합니다. 마지막 토큰만 계산합니다.',
      'X 모양 ' + before.length + ' × 3',
    ],
    ['    Z = ln(X)', '어텐션 직전에 각 행을 정규화합니다.', '첫 행 ' + vec(b.z[0])],
    ['    s = Z[-1, 0] * Z[:, 1]', '현재 입력 안에서만 마지막 질문과 각 키를 곱합니다.', vec(b.scores)],
    ['    e = np.exp(s - s.max())', '최댓값을 빼고 지수화합니다.', vec(b.e)],
    [
      '    h = X[-1] + [0., 0.75 * ((e/e.sum()) @ Z[:, 1]), 0.]',
      '가중합을 만든 뒤 첫 잔차를 더합니다.',
      vec(b.h),
    ],
    ['    u = ln(h)', 'MLP 앞에서 다시 정규화합니다.', vec(b.u)],
    [
      '    return h + [0., 0., max(0., u[0]+u[1]-1.)]',
      '둘째 잔차와 MLP를 더한 세 신호를 반환합니다.',
      vec(b.y),
    ],
    [
      'ids = [0, 1]',
      '시작할 때 대기열과 응답의 두 ID를 넣습니다. 반복문 밖에서 한 번만 실행합니다.',
      nameIds([0, 1]),
    ],
    ['for step in range(6):', '종료 토큰이 없더라도 여섯 번까지만 시도합니다.', index + 1 + '번째 생성'],
    [
      '    y = block(E[ids])',
      '누적된 ID로 임베딩을 다시 읽고 마지막 블록 출력을 구합니다.',
      arr(before) + ' → ' + vec(b.y),
    ],
    ['    logits = y @ W', '길이 3인 벡터와 3×6 행렬을 곱합니다. 각 열이 한 토큰의 점수입니다.', vec(logits)],
    [
      '    token = int(logits.argmax())',
      '이번 예제는 확률이 가장 큰 토큰을 고릅니다. Softmax 전후의 순위는 같습니다.',
      next + ' · ' + vocab[next],
    ],
    ['    if token == 5:', '종료 토큰을 만났는지 확인합니다.', next === 5 ? '종료 조건 충족' : '본문 토큰'],
    ['        break', '종료 토큰은 본문에 붙이지 않고 반복을 마칩니다.', next === 5 ? '반복 종료' : '건너뜀'],
    [
      '    print(words[token])',
      '선택한 문구를 한 줄 출력합니다.',
      next === 5 ? '출력하지 않음' : '이번 줄 · ' + vocab[next] + ' / 누적 · ' + nameIds(output),
    ],
    [
      mode === 2 ? '    pass' : '    ids.append(token)',
      mode === 2
        ? 'pass는 아무 동작도 하지 않습니다. 출력은 보이지만 ids는 그대로여서 다음에도 같은 접두사를 읽습니다.'
        : '본문 토큰의 번호를 ids 끝에 추가합니다. 종료 토큰이면 21행에서 이미 멈춰 이 줄은 실행하지 않습니다.',
      next === 5 ? '종료로 건너뜀' : arr(before) + ' → ' + arr(after),
    ],
  ]
  return {
    name: 'decoder.py',
    role: '어휘 투영과 반복 생성',
    description:
      'block.py의 전체 연결을 함수로 옮겼습니다. 두 입력 ID에서 시작해 마지막 블록 출력을 여섯 어휘의 점수로 바꾸고 선택한 문구를 메모장에 전달합니다. 해설과 출력은 선택한 생성 차례를 기준으로 합니다.',
    lines: lines.map(([text, meaning, example]) => ({ text, meaning, example })),
  }
}
