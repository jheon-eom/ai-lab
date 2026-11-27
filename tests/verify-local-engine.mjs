// Pure-logic regression checks for the local LLM sizing engine (14b).
//
// 엔진과 선택지를 복제하지 않고 그대로 불러온다(Node가 .ts의 타입만 지우고 실행, 22.18 이상).
//
// 완료 기준:
//   - 가중치·KV 캐시 크기가 원리 파트(메모리·정밀도 장)의 공식과 손계산 값에 일치한다.
//   - 배치 판정이 메모리 합계와 모순되지 않는다(올라간다고 한 것은 실제로 사용 가능한 양 이하).
//   - 분할 상태의 속도 상한은 전부 올라갔을 때보다 낮고, 느린 메모리만 쓸 때보다 높다.
//   - 비트를 낮추거나 컨텍스트를 줄이면 필요한 메모리가 늘지 않는다(단조성).
//   - 제안(가장 높은 정밀도 · 가장 긴 컨텍스트)이 전수 조사 결과와 일치한다.

let engine
let presets
try {
  engine = await import('../src/labs/local/engine.ts')
  presets = await import('../src/labs/local/presets.ts')
} catch (err) {
  console.error('엔진을 불러오지 못했습니다. 이 테스트는 .ts를 직접 실행하므로 Node 22.18 이상이 필요합니다.')
  console.error(String(err))
  process.exit(1)
}

const {
  GiB,
  RUNTIME_OVERHEAD_BYTES,
  TIGHT_RATIO,
  bestQuantThatFits,
  contextOptionsFor,
  kvBytes,
  kvBytesPerToken,
  maxContextThatFits,
  sizeModel,
  usableBytes,
  weightBytes,
} = engine
const { contextOptions, localDevices, localDevicesById, localModels, localModelsById, localQuants, localQuantsById } = presets

let failed = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`)
  if (!ok) failed++
}
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))

// ── 선택지 무결성 ────────────────────────────────────────
check('선택지: 모델 4 · 양자화 6 · 장치 5', localModels.length === 4 && localQuants.length === 6 && localDevices.length === 5)
check('선택지: id 중복 없음', [localModels, localQuants, localDevices].every((list) => new Set(list.map((x) => x.id)).size === list.length))
check(
  '선택지: 양자화는 비트 수 내림차순이고 모두 16 이하',
  localQuants.every((q, i) => q.bitsPerWeight <= 16 && (i === 0 || q.bitsPerWeight < localQuants[i - 1].bitsPerWeight)),
)
check(
  '선택지: GPU 장치만 느린 메모리를 갖고, GPU 대역폭이 RAM보다 크다',
  localDevices.every((d) => (d.kind === 'gpu') === !!d.slow && (!d.slow || d.fast.bandwidthGBs > d.slow.bandwidthGBs)),
)
check(
  '선택지: 빼 두는 몫이 전체보다 작다',
  localDevices.every((d) => d.fast.reservedGiB < d.fast.totalGiB && (!d.slow || d.slow.reservedGiB < d.slow.totalGiB)),
)
check('선택지: 컨텍스트 선택지는 오름차순', contextOptions.every((c, i) => i === 0 || c > contextOptions[i - 1]))

// ── 공식: 손계산과 대조 ──────────────────────────────────
const m8 = localModelsById['llama-3.1-8b']
const m70 = localModelsById['llama-3.1-70b']
const m1 = localModelsById['llama-3.2-1b']
const q4 = localQuantsById['q4']
const f16 = localQuantsById['f16']

check('8B: KV 캐시 토큰당 131,072바이트(128 KiB) = 2×32×8×128×2', kvBytesPerToken(m8) === 131072, `${kvBytesPerToken(m8)}`)
check('70B: KV 캐시 토큰당 327,680바이트(320 KiB) = 2×80×8×128×2', kvBytesPerToken(m70) === 327680, `${kvBytesPerToken(m70)}`)
check('1B: KV 캐시 토큰당 32,768바이트(32 KiB) = 2×16×8×64×2', kvBytesPerToken(m1) === 32768, `${kvBytesPerToken(m1)}`)
check('8B: 컨텍스트 8,192에서 KV 캐시 = 정확히 1 GiB', kvBytes(m8, 8192) === GiB)
check('8B: 컨텍스트 32,768에서 KV 캐시 = 정확히 4 GiB', kvBytes(m8, 32768) === 4 * GiB)
check('8B: 컨텍스트 131,072에서 KV 캐시 = 정확히 16 GiB', kvBytes(m8, 131072) === 16 * GiB)
check('8B F16: 가중치 = 파라미터 × 2바이트', near(weightBytes(m8, f16), 8.03e9 * 2))
check('8B Q4_K_M: 가중치 = 8.03e9 × 4.85 ÷ 8 ≈ 4.53 GiB', near(weightBytes(m8, q4) / GiB, 4.534, 1e-3), `${(weightBytes(m8, q4) / GiB).toFixed(3)}`)
check('70B F16: 가중치 ≈ 141 GB (정밀도 장의 "약 140 GB")', near(weightBytes(m70, f16) / 1e9, 141.2, 1e-3))
check('usableBytes: (전체 − 뺀 몫) × GiB', usableBytes({ totalGiB: 12, reservedGiB: 1, bandwidthGBs: 1 }) === 11 * GiB)
check('usableBytes: 음수가 되지 않는다', usableBytes({ totalGiB: 2, reservedGiB: 5, bandwidthGBs: 1 }) === 0)

// ── 본문·확인 문제에 쓴 숫자 ─────────────────────────────
{
  const gpu12 = localDevicesById['gpu-12']
  const base = sizeModel(m8, q4, 8192, gpu12)
  check('기본값(8B·Q4·8K·GPU 12GB): 전부 GPU', base.placement === 'full' && base.fastLayers === 32, `total=${(base.totalBytes / GiB).toFixed(2)}`)
  check('기본값: 합계 = 가중치 + 1 GiB + 여유', near(base.totalBytes, weightBytes(m8, q4) + GiB + RUNTIME_OVERHEAD_BYTES))
  check('기본값: 속도 상한 = 360e9 ÷ 가중치', near(base.tokensPerSecBound, 360e9 / weightBytes(m8, q4)))

  const long = sizeModel(m8, q4, 131072, gpu12)
  check('8B·Q4·128K·GPU 12GB: KV 캐시가 가중치보다 커서 분할', long.placement === 'partial' && long.kvBytes > long.weightBytes, `layers=${long.fastLayers}`)

  const gpu24 = localDevicesById['gpu-24']
  const big = sizeModel(m70, q4, 8192, gpu24)
  check('70B·Q4·8K·GPU 24GB: 80층 중 42층만 GPU', big.placement === 'partial' && big.fastLayers === 42, `layers=${big.fastLayers}`)
  const fullBound = (gpu24.fast.bandwidthGBs * 1e9) / big.weightBytes
  check(
    '70B 분할: 층의 절반 이상이 GPU에 있어도 속도 상한은 전부 올라갔을 때의 1/4 미만',
    big.fastFraction > 0.5 && big.tokensPerSecBound < fullBound / 4,
    `bound=${big.tokensPerSecBound.toFixed(2)} full=${fullBound.toFixed(2)}`,
  )
  const small = sizeModel(m8, q4, 8192, gpu24)
  check('GPU 24GB: 다 올라가는 8B가 분할된 70B보다 수십 배 빠르다(상한 기준)', small.tokensPerSecBound > big.tokensPerSecBound * 20)

  const uni16 = localDevicesById['unified-16']
  const u = sizeModel(m8, q4, 8192, uni16)
  check('8B·Q4·8K: 통합 메모리 16GB에도 전부 올라가지만 GPU 12GB보다 상한이 낮다', u.placement === 'full' && u.tokensPerSecBound < base.tokensPerSecBound)

  check('70B·Q4·8K·GPU 12GB: 올라가지 않음', sizeModel(m70, q4, 8192, gpu12).placement === 'no-fit')
}

// ── 전수 불변식 ──────────────────────────────────────────
let combos = 0
let okSum = true
let okFull = true
let okPartial = true
let okNoFit = true
let okBound = true
let okTight = true
for (const model of localModels) {
  for (const quant of localQuants) {
    for (const ctx of contextOptionsFor(model, contextOptions)) {
      for (const device of localDevices) {
        combos++
        const r = sizeModel(model, quant, ctx, device)
        const w = weightBytes(model, quant)
        const kv = kvBytes(model, ctx)
        if (!near(r.totalBytes, w + kv + RUNTIME_OVERHEAD_BYTES) || r.weightBytes !== w || r.kvBytes !== kv) okSum = false

        if (r.placement === 'full') {
          if (r.totalBytes > r.fastUsableBytes || r.fastLayers !== model.layers || r.fastFraction !== 1) okFull = false
          if (!near(r.tokensPerSecBound, (device.fast.bandwidthGBs * 1e9) / w)) okBound = false
          if (r.tight !== r.totalBytes / r.fastUsableBytes > TIGHT_RATIO) okTight = false
        } else if (r.placement === 'partial' || r.placement === 'slow-only') {
          // GPU 장치에서만 나오고, 양쪽에 놓인 양이 각자의 사용 가능량 이하여야 한다.
          const onFast = r.fastFraction * (w + kv) + r.overheadBytes
          const onSlow = (1 - r.fastFraction) * (w + kv)
          if (device.kind !== 'gpu' || r.totalBytes <= r.fastUsableBytes) okPartial = false
          if (onFast > r.fastUsableBytes + 1 || onSlow > r.slowUsableBytes + 1) okPartial = false
          if (r.fastLayers < 0 || r.fastLayers >= model.layers || !near(r.fastFraction, r.fastLayers / model.layers)) okPartial = false
          if ((r.placement === 'slow-only') !== (r.fastLayers === 0)) okPartial = false
          // 속도 상한은 전부 GPU일 때보다 낮고, 전부 RAM일 때 이상이다.
          const allFast = (device.fast.bandwidthGBs * 1e9) / w
          const allSlow = (device.slow.bandwidthGBs * 1e9) / w
          if (!(r.tokensPerSecBound < allFast && r.tokensPerSecBound >= allSlow * (1 - 1e-9))) okBound = false
          if (r.tight) okTight = false
        } else {
          if (r.tokensPerSecBound !== 0 || r.fastLayers !== 0) okNoFit = false
          if (r.totalBytes <= r.fastUsableBytes) okNoFit = false
          // GPU 장치라면 RAM으로 넘겨도 안 되는 경우여야 한다.
          if (device.kind === 'gpu' && r.totalBytes <= r.fastUsableBytes + r.slowUsableBytes - RUNTIME_OVERHEAD_BYTES - (w + kv) / model.layers) okNoFit = false
        }
      }
    }
  }
}
check(`전수(${combos}개 조합): 합계 = 가중치 + KV 캐시 + 여유`, okSum)
check('전수: 전부 올라감 판정은 실제로 사용 가능한 양 이하', okFull)
check('전수: 분할 판정은 GPU 장치에서만, 양쪽 모두 사용 가능한 양 이하', okPartial)
check('전수: 올라가지 않음 판정은 실제로 넘칠 때만', okNoFit)
check('전수: 속도 상한이 배치와 일치(전부 > 분할 ≥ RAM만)', okBound)
check('전수: 빠듯 표시는 전부 올라간 경우의 사용률 기준', okTight)

// ── 단조성 ───────────────────────────────────────────────
{
  let okQuant = true
  let okCtx = true
  let okSpeed = true
  for (const model of localModels) {
    for (const device of localDevices) {
      for (let i = 1; i < localQuants.length; i++) {
        const hi = sizeModel(model, localQuants[i - 1], 8192, device)
        const lo = sizeModel(model, localQuants[i], 8192, device)
        if (lo.totalBytes >= hi.totalBytes) okQuant = false
        // 둘 다 전부 올라가면 낮은 비트 쪽의 속도 상한이 더 높다.
        if (hi.placement === 'full' && lo.placement === 'full' && lo.tokensPerSecBound <= hi.tokensPerSecBound) okSpeed = false
        // 높은 비트가 올라가면 낮은 비트도 올라간다.
        if (hi.placement === 'full' && lo.placement !== 'full') okQuant = false
      }
      const opts = contextOptionsFor(model, contextOptions)
      for (let i = 1; i < opts.length; i++) {
        const short = sizeModel(model, q4, opts[i - 1], device)
        const longer = sizeModel(model, q4, opts[i], device)
        if (longer.totalBytes <= short.totalBytes) okCtx = false
        if (longer.placement === 'full' && short.placement !== 'full') okCtx = false
      }
    }
  }
  check('단조성: 비트를 낮추면 필요한 메모리가 줄고, 올라가던 것이 안 올라가게 되지 않는다', okQuant)
  check('단조성: 비트를 낮추면 속도 상한이 오른다(둘 다 전부 올라갈 때)', okSpeed)
  check('단조성: 컨텍스트를 늘리면 필요한 메모리가 늘고, 안 올라가던 것이 올라가게 되지 않는다', okCtx)
}

// ── 제안: 전수 조사와 대조 ───────────────────────────────
{
  let okBest = true
  let okMax = true
  for (const model of localModels) {
    for (const device of localDevices) {
      for (const ctx of contextOptionsFor(model, contextOptions)) {
        const fits = localQuants.filter((q) => sizeModel(model, q, ctx, device).placement === 'full')
        const expected = fits.length ? fits.reduce((a, b) => (b.bitsPerWeight > a.bitsPerWeight ? b : a)) : null
        const got = bestQuantThatFits(model, localQuants, ctx, device)
        if ((got?.id ?? null) !== (expected?.id ?? null)) okBest = false
      }
      for (const quant of localQuants) {
        const opts = contextOptionsFor(model, contextOptions)
        const fits = opts.filter((c) => sizeModel(model, quant, c, device).placement === 'full')
        const expected = fits.length ? Math.max(...fits) : null
        if (maxContextThatFits(model, quant, opts, device) !== expected) okMax = false
      }
    }
  }
  check('제안: 가장 높은 정밀도가 전수 조사와 일치', okBest)
  check('제안: 가장 긴 컨텍스트가 전수 조사와 일치', okMax)
  check('제안: 어떤 양자화도 안 올라가면 null', bestQuantThatFits(m70, localQuants, 8192, localDevicesById['cpu-16']) === null)
  check(
    '컨텍스트 선택지는 모델의 최대 길이를 넘지 않는다',
    contextOptionsFor({ ...m8, maxContext: 8192 }, contextOptions).every((c) => c <= 8192) &&
      contextOptionsFor({ ...m8, maxContext: 8192 }, contextOptions).length === 3,
  )
}

console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
