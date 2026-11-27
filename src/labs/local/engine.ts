/**
 * 14b · 로컬 LLM 구축 · 크기 계산 순수 엔진.
 *
 * "이 모델이 내 장치에 올라가는가, 올라가면 얼마나 빠를 수 있는가"를 원리 파트의 공식으로 계산한다.
 *   - 가중치 크기  = 파라미터 수 × 가중치당 비트 수 ÷ 8            (정밀도 장)
 *   - KV 캐시 크기 = 2 × 층 수 × KV 헤드 수 × 헤드 차원 × 컨텍스트 × 2바이트   (메모리 장)
 *   - 속도 상한    = 메모리 대역폭 ÷ 토큰마다 읽어야 하는 가중치 바이트      (메모리 장)
 *
 * 전부 근사다. 실제 사용량은 런타임·모델 파일·설정에 따라 달라지고, 실제 속도는 상한보다 낮다.
 * 이 파일은 DOM·네트워크·시간에 의존하지 않으며, 테스트가 그대로 불러와 검증한다.
 */

export const GiB = 1024 ** 3
/** KV 캐시 원소 하나의 바이트 수(fp16으로 유지한다고 가정). */
export const KV_BYTES_PER_VALUE = 2
/** 실행 버퍼·런타임이 쓰는 몫으로 잡아 두는 고정 여유(교육용 가정). */
export const RUNTIME_OVERHEAD_BYTES = 0.5 * GiB
/** 사용 가능한 메모리의 이 비율을 넘으면 '빠듯'으로 표시한다. */
export const TIGHT_RATIO = 0.9

export interface LocalModel {
  id: string
  label: string
  /** 파라미터 수. */
  params: number
  layers: number
  /** KV 캐시를 만드는 헤드 수(GQA에서는 Q 헤드보다 적다). */
  kvHeads: number
  headDim: number
  /** 모델이 학습 때 본 최대 컨텍스트 길이(토큰). */
  maxContext: number
}

export interface LocalQuant {
  id: string
  label: string
  /** 가중치 하나에 드는 평균 비트 수(근사). */
  bitsPerWeight: number
  note: string
}

export interface MemoryPool {
  /** 전체 용량(GiB). */
  totalGiB: number
  /** 운영체제·다른 앱·화면 출력 몫으로 빼 두는 양(GiB, 교육용 가정). */
  reservedGiB: number
  /** 초당 읽을 수 있는 양(GB/s = 10^9 바이트/초, 근사). */
  bandwidthGBs: number
}

export interface LocalDevice {
  id: string
  label: string
  /**
   * gpu     : 전용 VRAM(fast) + 시스템 RAM(slow). VRAM에 다 안 올라가면 일부 층을 RAM으로 넘긴다.
   * unified : GPU와 CPU가 한 메모리를 같이 쓴다(fast만).
   * cpu     : GPU 가속 없이 시스템 RAM만 쓴다(fast만).
   */
  kind: 'gpu' | 'unified' | 'cpu'
  fast: MemoryPool
  slow?: MemoryPool
  note: string
}

export type Placement =
  | 'full'     // 전부 빠른 메모리에 올라감
  | 'partial'  // 일부 층만 GPU에, 나머지는 시스템 RAM에
  | 'slow-only'// GPU에 한 층도 못 올리고 전부 시스템 RAM에
  | 'no-fit'   // 어디에도 다 올라가지 않음

export interface SizingResult {
  weightBytes: number
  kvBytesPerToken: number
  kvBytes: number
  overheadBytes: number
  totalBytes: number
  fastUsableBytes: number
  slowUsableBytes: number
  placement: Placement
  /** 빠른 메모리(GPU)에 올라간 층 수. full이면 전체 층 수. */
  fastLayers: number
  /** 빠른 메모리에 올라간 비율(0~1). */
  fastFraction: number
  /** 전부 올라갔을 때 사용 가능한 빠른 메모리 대비 사용률. full일 때만 의미가 있다. */
  fastUsage: number
  /** full이면서 사용률이 TIGHT_RATIO를 넘는가. */
  tight: boolean
  /** 메모리 대역폭 기준 토큰/초 이론 상한. no-fit이면 0. */
  tokensPerSecBound: number
}

// ── 크기 ─────────────────────────────────────────────────
export function weightBytes(model: LocalModel, quant: LocalQuant): number {
  return (model.params * quant.bitsPerWeight) / 8
}

/** 컨텍스트에 토큰 하나가 늘 때마다 KV 캐시가 커지는 양. K와 V 두 벌이라 2를 곱한다. */
export function kvBytesPerToken(model: LocalModel): number {
  return 2 * model.layers * model.kvHeads * model.headDim * KV_BYTES_PER_VALUE
}

export function kvBytes(model: LocalModel, contextTokens: number): number {
  return kvBytesPerToken(model) * contextTokens
}

export function usableBytes(pool: MemoryPool): number {
  return Math.max(0, pool.totalGiB - pool.reservedGiB) * GiB
}

// ── 배치와 속도 ──────────────────────────────────────────
/**
 * 모델을 어디에 올릴 수 있는지와 속도 상한을 계산한다.
 *
 * 분할(partial)일 때는 층 단위로 나눈다. GPU에 올린 층의 가중치와 KV 캐시는 VRAM에,
 * 나머지 층은 시스템 RAM에 둔다. 토큰 하나를 만들려면 모든 층의 가중치를 한 번씩 읽어야 하므로
 * 걸리는 시간은 (GPU 쪽 바이트 ÷ GPU 대역폭) + (RAM 쪽 바이트 ÷ RAM 대역폭)이다.
 */
export function sizeModel(
  model: LocalModel,
  quant: LocalQuant,
  contextTokens: number,
  device: LocalDevice,
): SizingResult {
  const w = weightBytes(model, quant)
  const kvPerToken = kvBytesPerToken(model)
  const kv = kvPerToken * contextTokens
  const overhead = RUNTIME_OVERHEAD_BYTES
  const total = w + kv + overhead
  const fastUsable = usableBytes(device.fast)
  const slowUsable = device.slow ? usableBytes(device.slow) : 0

  const base = {
    weightBytes: w,
    kvBytesPerToken: kvPerToken,
    kvBytes: kv,
    overheadBytes: overhead,
    totalBytes: total,
    fastUsableBytes: fastUsable,
    slowUsableBytes: slowUsable,
  }

  if (total <= fastUsable) {
    const usage = fastUsable > 0 ? total / fastUsable : 1
    return {
      ...base,
      placement: 'full',
      fastLayers: model.layers,
      fastFraction: 1,
      fastUsage: usage,
      tight: usage > TIGHT_RATIO,
      tokensPerSecBound: (device.fast.bandwidthGBs * 1e9) / w,
    }
  }

  if (device.kind === 'gpu' && device.slow) {
    // 층 하나가 차지하는 양(가중치 + KV 캐시)을 기준으로 GPU에 올릴 수 있는 층 수를 정한다.
    const perLayer = (w + kv) / model.layers
    const room = Math.max(0, fastUsable - overhead)
    const fastLayers = Math.min(model.layers - 1, Math.floor(room / perLayer))
    const fraction = fastLayers / model.layers
    const slowNeeded = (1 - fraction) * (w + kv)
    if (slowNeeded <= slowUsable) {
      const seconds =
        (fraction * w) / (device.fast.bandwidthGBs * 1e9) + ((1 - fraction) * w) / (device.slow.bandwidthGBs * 1e9)
      return {
        ...base,
        placement: fastLayers === 0 ? 'slow-only' : 'partial',
        fastLayers,
        fastFraction: fraction,
        fastUsage: 1,
        tight: false,
        tokensPerSecBound: 1 / seconds,
      }
    }
  }

  return {
    ...base,
    placement: 'no-fit',
    fastLayers: 0,
    fastFraction: 0,
    fastUsage: fastUsable > 0 ? total / fastUsable : Infinity,
    tight: false,
    tokensPerSecBound: 0,
  }
}

// ── 조정 제안 ────────────────────────────────────────────
/** 주어진 컨텍스트에서 전부 빠른 메모리에 올라가는 양자화 중 비트 수가 가장 높은 것. 없으면 null. */
export function bestQuantThatFits(
  model: LocalModel,
  quants: LocalQuant[],
  contextTokens: number,
  device: LocalDevice,
): LocalQuant | null {
  let best: LocalQuant | null = null
  for (const q of quants) {
    if (sizeModel(model, q, contextTokens, device).placement !== 'full') continue
    if (!best || q.bitsPerWeight > best.bitsPerWeight) best = q
  }
  return best
}

/** 주어진 양자화에서 전부 빠른 메모리에 올라가는 가장 긴 컨텍스트. 없으면 null. */
export function maxContextThatFits(
  model: LocalModel,
  quant: LocalQuant,
  contextOptions: number[],
  device: LocalDevice,
): number | null {
  let best: number | null = null
  for (const ctx of contextOptions) {
    if (ctx > model.maxContext) continue
    if (sizeModel(model, quant, ctx, device).placement !== 'full') continue
    if (best === null || ctx > best) best = ctx
  }
  return best
}

/** 모델이 지원하는 범위 안의 컨텍스트 선택지만 남긴다. */
export function contextOptionsFor(model: LocalModel, contextOptions: number[]): number[] {
  return contextOptions.filter((ctx) => ctx <= model.maxContext)
}
