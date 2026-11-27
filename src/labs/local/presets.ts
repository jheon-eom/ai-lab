import type { LocalDevice, LocalModel, LocalQuant } from './engine'

/**
 * 14b · 로컬 LLM 구축 실습의 선택지.
 *
 * 추천 목록이 아니라 크기 감각을 잡기 위한 예시다. 모델은 이 사이트가 원리 파트에서 계속 써 온
 * Llama 3 계열의 공개 구성값(config.json)을 그대로 쓴다. 양자화의 비트 수와 장치의 대역폭은 근사값이고,
 * 실제 파일 크기·실제 속도는 모델 파일과 제품마다 다르다.
 */

// 근거: Meta Llama 3.1 / 3.2 공개 config (num_hidden_layers, num_key_value_heads, hidden_size ÷ num_attention_heads).
export const localModels: LocalModel[] = [
  { id: 'llama-3.2-1b', label: 'Llama 3.2 1B', params: 1.24e9, layers: 16, kvHeads: 8, headDim: 64, maxContext: 131072 },
  { id: 'llama-3.2-3b', label: 'Llama 3.2 3B', params: 3.21e9, layers: 28, kvHeads: 8, headDim: 128, maxContext: 131072 },
  { id: 'llama-3.1-8b', label: 'Llama 3.1 8B', params: 8.03e9, layers: 32, kvHeads: 8, headDim: 128, maxContext: 131072 },
  { id: 'llama-3.1-70b', label: 'Llama 3.1 70B', params: 70.6e9, layers: 80, kvHeads: 8, headDim: 128, maxContext: 131072 },
]

// GGUF 파일에서 흔히 보는 양자화 이름과 가중치당 평균 비트 수(근사).
// 이름의 숫자가 곧 비트 수는 아니다. 층마다 다른 비트를 섞어 쓰기 때문에 평균은 조금 높다.
export const localQuants: LocalQuant[] = [
  { id: 'f16', label: 'F16', bitsPerWeight: 16, note: '양자화 없음 · 기준' },
  { id: 'q8', label: 'Q8_0', bitsPerWeight: 8.5, note: '원본과 거의 같음' },
  { id: 'q6', label: 'Q6_K', bitsPerWeight: 6.56, note: '손실 작음' },
  { id: 'q5', label: 'Q5_K_M', bitsPerWeight: 5.69, note: '여유가 있을 때' },
  { id: 'q4', label: 'Q4_K_M', bitsPerWeight: 4.85, note: '흔한 기본값' },
  { id: 'q3', label: 'Q3_K_M', bitsPerWeight: 3.91, note: '품질 저하가 커지기 시작' },
]

export const contextOptions: number[] = [2048, 4096, 8192, 16384, 32768, 131072]

// 장치는 제품이 아니라 부류다. 대역폭은 공개 사양 수준의 근사값(GB/s)이고,
// reserved는 운영체제·다른 앱·화면 출력 몫으로 빼 둔 교육용 가정이다.
export const localDevices: LocalDevice[] = [
  {
    id: 'cpu-16',
    label: 'CPU만 · RAM 16GB',
    kind: 'cpu',
    fast: { totalGiB: 16, reservedGiB: 5, bandwidthGBs: 70 },
    note: 'GPU 가속 없음. 노트북급 DDR5 듀얼 채널 기준.',
  },
  {
    id: 'unified-16',
    label: '통합 메모리 16GB',
    kind: 'unified',
    fast: { totalGiB: 16, reservedGiB: 5, bandwidthGBs: 100 },
    note: 'GPU와 CPU가 한 메모리를 같이 쓰는 노트북.',
  },
  {
    id: 'gpu-12',
    label: 'GPU 12GB + RAM 32GB',
    kind: 'gpu',
    fast: { totalGiB: 12, reservedGiB: 1, bandwidthGBs: 360 },
    slow: { totalGiB: 32, reservedGiB: 6, bandwidthGBs: 80 },
    note: '보급형 그래픽 카드가 달린 데스크톱.',
  },
  {
    id: 'gpu-24',
    label: 'GPU 24GB + RAM 64GB',
    kind: 'gpu',
    fast: { totalGiB: 24, reservedGiB: 1, bandwidthGBs: 1000 },
    slow: { totalGiB: 64, reservedGiB: 8, bandwidthGBs: 80 },
    note: '상위 그래픽 카드가 달린 데스크톱.',
  },
  {
    id: 'unified-64',
    label: '통합 메모리 64GB',
    kind: 'unified',
    fast: { totalGiB: 64, reservedGiB: 8, bandwidthGBs: 400 },
    note: '통합 메모리가 큰 워크스테이션급.',
  },
]

export const localModelsById: Record<string, LocalModel> = Object.fromEntries(localModels.map((m) => [m.id, m]))
export const localQuantsById: Record<string, LocalQuant> = Object.fromEntries(localQuants.map((q) => [q.id, q]))
export const localDevicesById: Record<string, LocalDevice> = Object.fromEntries(localDevices.map((d) => [d.id, d]))
