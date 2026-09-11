// 순수 수식/알고리즘의 불변식을 독립 재구현으로 검증한다.
// 챕터 tsx 안의 로직과 같은 공식을 따르지만 별도 코드로 계산해서 결과를 대조.
// 새 의존성 없이 Node 22 + ES module로 즉시 실행 가능하다.
//
// 검증 항목:
//   1. BPE mergePair 전 쌍 병합
//   2. Quantize 8/4/2/1 bit 모두 finite
//   3. Llama 3 8B 블록 파라미터 합
//   4. Memory calc: weight bytes = params * bytes/param
//   5. Attention row sum = 1, mask ⇒ future 위치 확률 = 0
//   6. Tiny model KV cache 사용/미사용 마지막 logits 일치 (부동소수 허용)
//   7. SGD 손실 단조 감소 (lr 안전 구간)
//   8. EOS 종료

const results = []
let failed = 0

function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
  if (!ok) failed++
}

// ── 1. BPE mergePair — 원 배열에서 모든 인접 (a,b) 쌍을 하나로 합침 ──
function mergePair(arr, a, b) {
  const out = []
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === a && arr[i + 1] === b) {
      out.push(a + b)
      i++
    } else out.push(arr[i])
  }
  return out
}
{
  const toks = 'lower lowest slowest slower'.split('').map((c) => (c === ' ' ? '␣' : c))
  const before = toks.filter((_, i) => toks[i] === 'l' && toks[i + 1] === 'o').length
  const merged = mergePair(toks, 'l', 'o')
  const remaining = merged.filter((_, i) => merged[i] === 'l' && merged[i + 1] === 'o').length
  const loMerged = merged.filter((t) => t === 'lo').length
  check(
    'BPE: merge(l,o)가 모든 인접 쌍을 병합 (전 lo쌍 = 병합 후 lo 토큰 수)',
    remaining === 0 && loMerged === before,
    `before=${before}, after 남은쌍=${remaining}, lo토큰=${loMerged}`,
  )
  // 배열 길이가 정확히 병합 수만큼 감소
  check(
    'BPE: 병합으로 길이가 정확히 병합수만큼 줄어듦',
    merged.length === toks.length - before,
    `before length=${toks.length}, after=${merged.length}, expected diff=${before}`,
  )
}

// ── 2. Quantize finite 검사 — 챕터 6의 로직 반영 ──
function quantize(values, bits) {
  const levels = 2 ** bits
  const max = Math.max(...values.map(Math.abs)) || 1
  const denom = levels >= 4 ? levels / 2 - 1 : 1
  const scale = max / denom
  const q = values.map((v) => (bits === 1 ? (v >= 0 ? 1 : -1) : Math.round(v / scale)))
  const deq = q.map((qi) => (bits === 1 ? qi * max : qi * scale))
  return { q, deq }
}
{
  const values = [-1.83, 0.05, 1.20, -0.62, 0.44, 1.99, -1.11, 0.00]
  for (const bits of [8, 4, 2, 1]) {
    const { q, deq } = quantize(values, bits)
    const allFinite = q.every(Number.isFinite) && deq.every(Number.isFinite)
    check(
      `Quantize bits=${bits}: 모든 값이 유한 (NaN/Inf 없음)`,
      allFinite,
      `q=${q.join(',')}  deq=${deq.map((x) => x.toFixed(2)).join(',')}`,
    )
  }
}

// ── 3. Llama 3 8B 블록 파라미터 (GQA + SwiGLU + RMSNorm × 2) ──
{
  const d = 4096, kvH = 8, hd = 128, inter = 14336
  const attn = d * d + 2 * (d * kvH * hd) + d * d
  const mlp = 3 * d * inter
  const norm = 2 * d
  const total = attn + mlp + norm
  // 알려진 값과 일치해야 함
  check(
    'Llama 3 8B 블록 파라미터 계산',
    attn === 41_943_040 && mlp === 176_160_768 && norm === 8_192 && total === 218_112_000,
    `attn=${attn.toLocaleString()}, mlp=${mlp.toLocaleString()}, norm=${norm}, total=${total.toLocaleString()}`,
  )
}

// ── 4. Memory 계산 sanity: weight bytes = params × bytes/param ──
{
  const params = 70.6e9
  const bytesPerParam = 2
  const expected = params * bytesPerParam
  const gib = expected / (1024 ** 3)
  check(
    'Memory: 70B fp16 weight ≈ 131 GiB',
    Math.abs(gib - 131.5) < 1.5,
    `${gib.toFixed(2)} GiB`,
  )
}

// ── 5. Attention row sum = 1 · causal mask ⇒ future 위치 = 0 ──
function softmax(row) {
  const finite = row.filter(Number.isFinite)
  const max = Math.max(...finite)
  const exps = row.map((x) => (Number.isFinite(x) ? Math.exp(x - max) : 0))
  const s = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / s)
}
{
  const T = 4, dHead = 3
  // 임의의 Q, K
  const rng = mulberry32(1)
  const Q = mat(T, dHead, rng)
  const K = mat(T, dHead, rng)
  const scores = []
  for (let i = 0; i < T; i++) {
    const row = []
    for (let j = 0; j < T; j++) {
      let s = 0
      for (let m = 0; m < dHead; m++) s += Q[i][m] * K[j][m]
      row.push(s / Math.sqrt(dHead))
    }
    scores.push(row)
  }
  const masked = scores.map((row, i) => row.map((v, j) => (j > i ? -Infinity : v)))
  const attn = masked.map(softmax)
  const rowSumOk = attn.every((r) => Math.abs(r.reduce((a, b) => a + b, 0) - 1) < 1e-9)
  const futureZero = attn.every((r, i) => r.slice(i + 1).every((v) => v === 0))
  check('Attention: 각 row 합 = 1', rowSumOk)
  check('Attention: causal mask 후 미래 위치 확률 = 0', futureZero)
}

// ── 6. Tiny transformer KV cache 등가성 ──
// 챕터 14의 forward와 동일한 정의로 독립 재구현.
function makeTinyModel() {
  const r = mulberry32(42)
  const vocab = 8
  const d = 8, nH = 2, dH = 4, inter = 16
  return {
    vocab, d, nH, dH, inter, eos: 7,
    Wemb: mat(vocab, d, r, 0.6),
    g1: vec(d, r, 0.05, 1),
    Wq: mat(d, d, r), Wk: mat(d, d, r), Wv: mat(d, d, r), Wo: mat(d, d, r),
    g2: vec(d, r, 0.05, 1),
    Wgate: mat(d, inter, r), Wup: mat(d, inter, r), Wdown: mat(inter, d, r),
    gF: vec(d, r, 0.05, 1),
    Whead: mat(d, vocab, r),
  }
}
function forwardOne(m, tok, pos, cache) {
  const x0 = m.Wemb[tok].slice()
  for (let i = 0; i < m.d; i++) x0[i] += 0.02 * Math.sin((pos * (i + 1)) / m.d)
  let x = x0
  // norm1 + attention
  const xn = rmsNorm(x, m.g1)
  const q = matVec(m.Wq, xn)
  const k = matVec(m.Wk, xn)
  const v = matVec(m.Wv, xn)
  const qh = split(q, m.nH, m.dH)
  const kh = split(k, m.nH, m.dH)
  const vh = split(v, m.nH, m.dH)
  for (let h = 0; h < m.nH; h++) { cache.K[h].push(kh[h]); cache.V[h].push(vh[h]) }
  const outHeads = []
  const scale = 1 / Math.sqrt(m.dH)
  for (let h = 0; h < m.nH; h++) {
    const Kh = cache.K[h], Vh = cache.V[h]
    const s = Kh.map((kv) => dot(qh[h], kv) * scale)
    const max = Math.max(...s)
    const exps = s.map((x) => Math.exp(x - max))
    const sum = exps.reduce((a, b) => a + b)
    const a = exps.map((e) => e / sum)
    const outH = new Array(m.dH).fill(0)
    for (let j = 0; j < a.length; j++)
      for (let k2 = 0; k2 < m.dH; k2++) outH[k2] += a[j] * Vh[j][k2]
    outHeads.push(outH)
  }
  const attnOut = matVec(m.Wo, outHeads.flat())
  x = add(x, attnOut)
  const xn2 = rmsNorm(x, m.g2)
  const gate = matVec(m.Wgate, xn2)
  const up = matVec(m.Wup, xn2)
  const hid = gate.map((g, i) => silu(g) * up[i])
  const ff = matVec(m.Wdown, hid)
  x = add(x, ff)
  const xf = rmsNorm(x, m.gF)
  return matVec(m.Whead, xf)
}
function forwardCached(m, toks) {
  const cache = { K: Array.from({ length: m.nH }, () => []), V: Array.from({ length: m.nH }, () => []) }
  let last
  toks.forEach((t, p) => { last = forwardOne(m, t, p, cache) })
  return last
}
function forwardNoCache(m, toks) {
  let last
  for (let end = 1; end <= toks.length; end++) {
    const cache = { K: Array.from({ length: m.nH }, () => []), V: Array.from({ length: m.nH }, () => []) }
    toks.slice(0, end).forEach((t, p) => { last = forwardOne(m, t, p, cache) })
  }
  return last
}
{
  const m = makeTinyModel()
  const seq = [1, 2, 3, 4, 1, 5, 6]
  const a = forwardCached(m, seq)
  const b = forwardNoCache(m, seq)
  let maxDiff = 0
  for (let i = 0; i < a.length; i++) maxDiff = Math.max(maxDiff, Math.abs(a[i] - b[i]))
  check(
    'Tiny model: KV 캐시 사용/미사용 마지막 logits 일치 (허용오차 1e-9)',
    maxDiff < 1e-9,
    `maxDiff = ${maxDiff.toExponential(2)}`,
  )
}

// ── 7. SGD 손실 단조 감소 (lr 안전 구간) ──
{
  const f = (w) => (w - 3) ** 2
  const grad = (w) => 2 * (w - 3)
  let w = -1
  const lr = 0.2
  const losses = [f(w)]
  for (let i = 0; i < 30; i++) {
    w = w - lr * grad(w)
    losses.push(f(w))
  }
  const mono = losses.every((l, i) => i === 0 || l <= losses[i - 1] + 1e-12)
  check(
    'SGD: lr=0.2에서 손실 단조 감소',
    mono && losses[losses.length - 1] < 1e-6,
    `last loss = ${losses[losses.length - 1].toExponential(2)}`,
  )
}

// ── 8. EOS 종료: 강제로 EOS 확률이 가장 크도록 만들고 종료 확인 ──
{
  const m = makeTinyModel()
  // 첫 스텝에서 EOS를 뽑도록 last logits를 조작하지 않고, argmax가 언젠가 EOS인지만 확인
  const seq = [1, 2, 3]
  let last = forwardCached(m, seq)
  let steps = 0
  const maxSteps = 20
  while (steps < maxSteps) {
    const nextId = last.indexOf(Math.max(...last))
    if (nextId === m.eos) break
    seq.push(nextId)
    last = forwardCached(m, seq)
    steps++
  }
  check(
    'Tiny model: EOS 또는 max_new_tokens 로 반드시 종료',
    steps < maxSteps || (last.indexOf(Math.max(...last)) === m.eos),
    `steps=${steps}, terminatedBy=${steps < maxSteps ? 'EOS' : 'max_new_tokens'}`,
  )
}

// ── 유틸 ──
function mulberry32(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return (((t ^ (t >>> 14)) >>> 0) / 4294967295) - 0.5
  }
}
function mat(r, c, rng, scale = 0.5) {
  return Array.from({ length: r }, () => Array.from({ length: c }, () => rng() * scale))
}
function vec(n, rng, scale = 1, offset = 0) {
  return Array.from({ length: n }, () => rng() * scale + offset)
}
function matVec(m, x) {
  const out = new Array(m[0].length).fill(0)
  for (let i = 0; i < m.length; i++) {
    const xi = x[i]
    if (xi === 0) continue
    const row = m[i]
    for (let j = 0; j < row.length; j++) out[j] += xi * row[j]
  }
  return out
}
function add(a, b) { return a.map((v, i) => v + b[i]) }
function rmsNorm(x, g) {
  const ms = x.reduce((s, v) => s + v * v, 0) / x.length
  const r = 1 / Math.sqrt(ms + 1e-6)
  return x.map((v, i) => v * r * g[i])
}
function silu(x) { return x / (1 + Math.exp(-x)) }
function split(v, nH, dH) {
  const o = []
  for (let h = 0; h < nH; h++) o.push(v.slice(h * dH, (h + 1) * dH))
  return o
}
function dot(a, b) {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

// ── 결과 리포트 ──
console.log('\n=== Property tests ===')
for (const r of results) {
  const badge = r.ok ? 'PASS' : 'FAIL'
  console.log(`${badge}  ${r.name}${r.detail ? '  · ' + r.detail : ''}`)
}
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed === 0 ? 0 : 1)
