import { lazy } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'

export type Chapter = {
  id: string
  title: string
  subtitle: string
  group: string
  /** true면 이 챕터에 확인 문제가 있고, 이해도 진행률(★) 분모에 포함된다. */
  hasQuiz: boolean
  /**
   * ⌘K 팔레트가 챕터 자체를 매칭할 때 쓰는 추가 키워드.
   * (용어 사전과 겹치는 원소가 있다면 그 용어는 공통 데이터(`src/glossary/data.ts`)를 신뢰한다.)
   */
  keywords?: string[]
  Component: LazyExoticComponent<ComponentType>
}

const RELOAD_KEY = 'ai-lab.chunkReloadAt'

// After a new deploy, a tab opened before it still asks for the old chapter files, which no
// longer exist. Reload once to pick up the current build; if that was already tried a moment
// ago, let the error reach the ErrorBoundary instead of reloading forever.
function reloadForStaleBuild(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? '0')
    if (Date.now() - last < 30_000) return false
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    return false
  }
  window.location.reload()
  return true
}

const l = <K extends string>(loader: () => Promise<Record<string, ComponentType>>, name: K) =>
  lazy(() =>
    loader().then(
      (m) => ({ default: m[name] }),
      (err: unknown) => {
        // Keep the loading state on screen until the reload replaces the page.
        if (reloadForStaleBuild()) return new Promise<never>(() => {})
        throw err
      },
    ),
  )

export const chapters: Chapter[] = [
  {
    id: 'intro',
    title: '왜 하드웨어부터인가',
    subtitle: '지도',
    group: '시작',
    hasQuiz: false,
    keywords: ['소개', '지도', '가이드', '읽는 순서', 'roadmap'],
    Component: l(() => import('./0-intro'), 'IntroChapter'),
  },

  {
    id: 'transistor',
    title: '트랜지스터',
    subtitle: '스위치 하나',
    group: '하드웨어',
    hasQuiz: true,
    keywords: ['transistor', 'MOSFET', 'gate', 'source', 'drain', '반도체', '스위치', '문턱전압', 'Vth'],
    Component: l(() => import('./1-transistor'), 'TransistorChapter'),
  },
  {
    id: 'logic-gate',
    title: '논리 게이트',
    subtitle: '스위치의 조합',
    group: '하드웨어',
    hasQuiz: true,
    keywords: ['AND', 'OR', 'NOT', 'NAND', 'XOR', '게이트', '진리표', '가산기', 'adder', 'boolean'],
    Component: l(() => import('./2-logic-gate'), 'LogicGateChapter'),
  },
  {
    id: 'cpu-gpu',
    title: 'CPU vs GPU',
    subtitle: '왜 병렬이 필요한가',
    group: '하드웨어',
    hasQuiz: true,
    keywords: ['CPU', 'GPU', 'SIMT', 'SIMD', 'core', 'SM', 'warp', '병렬', 'throughput', 'latency'],
    Component: l(() => import('./3-cpu-gpu'), 'CpuGpuChapter'),
  },
  {
    id: 'memory',
    title: '메모리 계층',
    subtitle: '레지스터부터 HBM까지',
    group: '하드웨어',
    hasQuiz: true,
    keywords: ['memory', '메모리', 'HBM', 'VRAM', 'DRAM', 'cache', 'L1', 'L2', '레지스터', '대역폭', 'roofline'],
    Component: l(() => import('./4-memory'), 'MemoryChapter'),
  },
  {
    id: 'matmul',
    title: '행렬 곱과 텐서 코어',
    subtitle: 'MAC이 모든 것이다',
    group: '하드웨어',
    hasQuiz: true,
    keywords: ['matmul', '행렬 곱', 'MAC', 'FMA', 'tensor core', '텐서 코어', 'MMA', 'WGMMA', 'tiling', 'GEMM', 'CUTLASS'],
    Component: l(() => import('./5-matmul'), 'MatMulChapter'),
  },
  {
    id: 'precision',
    title: '수 표현과 양자화',
    subtitle: 'FP32/FP16/INT8',
    group: '하드웨어',
    hasQuiz: true,
    keywords: ['precision', 'FP32', 'FP16', 'BF16', 'FP8', 'INT8', 'INT4', 'quantization', '양자화', 'dtype'],
    Component: l(() => import('./6-precision'), 'PrecisionChapter'),
  },

  {
    id: 'neuron',
    title: '뉴런과 신경망',
    subtitle: '가중합과 활성화',
    group: '신경망',
    hasQuiz: true,
    keywords: ['neuron', '뉴런', 'ReLU', 'sigmoid', '가중합'],
    Component: l(() => import('./7-neuron'), 'NeuronChapter'),
  },
  {
    id: 'training',
    title: '학습과 역전파',
    subtitle: '손실·기울기·SGD',
    group: '신경망',
    hasQuiz: true,
    keywords: ['training', '학습', 'backprop', '역전파', 'SGD', 'Adam', 'optimizer'],
    Component: l(() => import('./7b-training'), 'TrainingChapter'),
  },
  {
    id: 'transformer',
    title: '트랜스포머 전체 지도',
    subtitle: '블록 다이어그램',
    group: '신경망',
    hasQuiz: true,
    keywords: ['transformer', '트랜스포머', 'FFN', 'MLP', 'residual', 'LayerNorm', 'RMSNorm', 'block'],
    Component: l(() => import('./8-transformer'), 'TransformerChapter'),
  },

  {
    id: 'tokenizer',
    title: '① 토크나이저',
    subtitle: '문자→정수',
    group: 'LLM 파이프라인',
    hasQuiz: true,
    keywords: ['tokenizer', '토크나이저', 'BPE', 'byte pair encoding', 'vocab', 'token', 'subword'],
    Component: l(() => import('./9-tokenizer'), 'TokenizerChapter'),
  },
  {
    id: 'embedding',
    title: '② 임베딩',
    subtitle: '정수→벡터',
    group: 'LLM 파이프라인',
    hasQuiz: true,
    keywords: ['embedding', '임베딩', 'lookup', 'vector', '벡터', 'd_model', 'positional encoding', 'RoPE'],
    Component: l(() => import('./10-embedding'), 'EmbeddingChapter'),
  },
  {
    id: 'attention',
    title: '③ 어텐션',
    subtitle: '어느 토큰을 볼까',
    group: 'LLM 파이프라인',
    hasQuiz: true,
    keywords: ['attention', '어텐션', 'Q', 'K', 'V', 'query', 'key', 'value', 'multi-head', 'MHA', 'GQA', 'causal mask'],
    Component: l(() => import('./11-attention'), 'AttentionChapter'),
  },
  {
    id: 'mlp',
    title: '④ MLP / FFN',
    subtitle: '단어별 비선형 변환',
    group: 'LLM 파이프라인',
    hasQuiz: true,
    keywords: ['MLP', 'FFN', 'feedforward', 'SwiGLU', 'GELU', 'up-projection', 'down-projection', '비선형'],
    Component: l(() => import('./12-mlp'), 'MlpChapter'),
  },
  {
    id: 'sampling',
    title: '⑤ 로짓과 샘플링',
    subtitle: 'softmax·temperature',
    group: 'LLM 파이프라인',
    hasQuiz: true,
    keywords: ['logits', '로짓', 'top-k', 'top-p', 'nucleus', 'sampling', 'greedy'],
    Component: l(() => import('./13-sampling'), 'SamplingChapter'),
  },

  {
    id: 'full',
    title: '전체 흐름',
    subtitle: '전자→토큰',
    group: '통합',
    hasQuiz: true,
    keywords: ['pipeline', '통합', 'end-to-end', '전체', 'stack'],
    Component: l(() => import('./14-full-pipeline'), 'FullPipelineChapter'),
  },
  {
    id: 'local-llm',
    title: '로컬 LLM 구축',
    subtitle: '내 컴퓨터에서 돌리기',
    group: '통합',
    hasQuiz: true,
    keywords: ['local', '로컬', '로컬 LLM', 'Ollama', 'llama.cpp', 'GGUF', 'VRAM', '오프로딩', 'offload', '양자화', 'Q4_K_M', '통합 메모리', 'self-host', '셀프 호스팅', 'open weights', '오픈 소스 모델'],
    Component: l(() => import('./14b-local-llm'), 'LocalLlmChapter'),
  },

  {
    id: 'prompt-spec',
    title: '프롬프트를 작업 명세로',
    subtitle: '다섯 요소 · A/B',
    group: '활용과 검증',
    hasQuiz: true,
    keywords: ['prompt', '프롬프트', '명세', 'spec', 'task', '작업 명세', 'few-shot', 'temperature'],
    Component: l(() => import('./15-prompt-spec'), 'PromptSpecChapter'),
  },
  {
    id: 'prompt-evaluation',
    title: '프롬프트 평가와 개선',
    subtitle: '평가 세트 · 회귀',
    group: '활용과 검증',
    hasQuiz: true,
    keywords: ['evaluation', '평가', 'eval', 'regression', '회귀', 'holdout', '검증 세트', 'A/B'],
    Component: l(() => import('./16-prompt-evaluation'), 'PromptEvaluationChapter'),
  },
  {
    id: 'context-design',
    title: '컨텍스트 설계와 근거',
    subtitle: '검색 · 예산 · 인용',
    group: '활용과 검증',
    hasQuiz: true,
    keywords: ['context', '컨텍스트', 'retrieval', '검색', 'RAG', 'grounding', '근거', 'citation', '인용', '예산', 'budget'],
    Component: l(() => import('./17-context-design'), 'ContextDesignChapter'),
  },
  {
    id: 'harness-basics',
    title: '하네스 첫걸음',
    subtitle: '모델 · 실행기 · 도구 · 사람',
    group: '활용과 검증',
    hasQuiz: true,
    keywords: ['harness', '하네스', '하네스 엔지니어링', '입문', '실행 환경', '완료 기준', '공지 저장'],
    Component: l(() => import('./22-harness'), 'HarnessBasicsChapter'),
  },
  {
    id: 'tool-workflows',
    title: '도구 호출과 실행 흐름',
    subtitle: '스키마 · 재시도 · 멱등성',
    group: '활용과 검증',
    hasQuiz: true,
    keywords: ['tool', '도구', 'workflow', '워크플로', 'agent', '에이전트', 'idempotency', '멱등성', '재시도', 'retry', 'schema'],
    Component: l(() => import('./18-tool-workflows'), 'ToolWorkflowsChapter'),
  },
  {
    id: 'agent-loop',
    title: '에이전트 루프와 컨텍스트 관리',
    subtitle: '루프 · 캐시 · 요약 · 위임',
    group: '활용과 검증',
    hasQuiz: true,
    keywords: ['agent loop', '에이전트 루프', 'harness', '하네스', 'context window', '컨텍스트 윈도우', 'compaction', '컴팩션', '요약 압축', 'subagent', '서브에이전트', 'prompt caching', '프롬프트 캐싱', 'MCP'],
    Component: l(() => import('./18b-agent-loop'), 'AgentLoopChapter'),
  },
  {
    id: 'harness-permissions',
    title: '권한 경계와 승인',
    subtitle: '기본 거부 · 최소 권한 · 승인',
    group: '활용과 검증',
    hasQuiz: true,
    keywords: ['permission', '권한', '정책', 'policy', 'approval', '승인', 'least privilege', '최소 권한', 'default deny', 'sandbox', '샌드박스'],
    Component: l(() => import('./19-harness-permissions'), 'HarnessPermissionsChapter'),
  },
  {
    id: 'prompt-injection',
    title: '프롬프트 인젝션 최종 미션',
    subtitle: '신뢰 경계 · 다층 방어 · 감사',
    group: '활용과 검증',
    hasQuiz: true,
    keywords: ['prompt injection', '프롬프트 인젝션', 'injection', 'trust boundary', '신뢰 경계', 'defense in depth', '다층 방어', 'audit', '감사', 'exfiltration', '유출'],
    Component: l(() => import('./20-prompt-injection'), 'PromptInjectionChapter'),
  },
  {
    id: 'reliability',
    title: '환각과 사실 확인',
    subtitle: '근거 · 보류 · 검증',
    group: '실전 설계',
    hasQuiz: true,
    keywords: ['hallucination', '환각', '사실 확인', 'abstention', '보류', '신뢰도'],
    Component: l(() => import('./21-practical'), 'ReliabilityChapter'),
  },
  {
    id: 'korean-rag',
    title: '한국어 RAG와 검색 평가',
    subtitle: '한국어 · 재현율 · RRF',
    group: '실전 설계',
    hasQuiz: true,
    keywords: ['한국어', 'RAG', 'NFC', 'Unicode', '정밀도', '재현율', 'recall', 'precision', 'RRF', '검색 평가'],
    Component: l(() => import('./21-practical'), 'KoreanRagChapter'),
  },
  {
    id: 'model-adaptation',
    title: '프롬프트·RAG·파인튜닝 선택',
    subtitle: '원인 진단 · 데이터 · 평가',
    group: '실전 설계',
    hasQuiz: true,
    keywords: ['fine-tuning', '파인튜닝', '모델 선택', '학습 데이터', 'holdout', '프롬프트 개선'],
    Component: l(() => import('./21-practical'), 'ModelAdaptationChapter'),
  },
  {
    id: 'multimodal',
    title: '이미지·표·음성 이해',
    subtitle: '단위 · OCR · 원문 대조',
    group: '실전 설계',
    hasQuiz: true,
    keywords: ['multimodal', '멀티모달', 'OCR', '이미지', '음성', '표 추출', '단위'],
    Component: l(() => import('./21-practical'), 'MultimodalChapter'),
  },
  {
    id: 'llm-operations',
    title: '비용·지연·운영 설계',
    subtitle: '토큰 비용 · TTFT · P95',
    group: '실전 설계',
    hasQuiz: true,
    keywords: ['비용', '원화', '토큰 단가', 'TTFT', 'P95', '지연', '운영', '캐시', '재시도'],
    Component: l(() => import('./21-practical'), 'LlmOperationsChapter'),
  },
  {
    id: 'harness-engineering',
    title: '하네스 설계와 복구',
    subtitle: '중간 기록 · 재개 · 결과 검증',
    group: '실전 설계',
    hasQuiz: true,
    keywords: ['harness engineering', '하네스 엔지니어링', 'checkpoint', '체크포인트', 'artifact', '산출물', '복구', '재개', '멱등성', '완료 검증'],
    Component: l(() => import('./22-harness'), 'HarnessEngineeringChapter'),
  },
]

export const quizChapterIds = new Set(chapters.filter((c) => c.hasQuiz).map((c) => c.id))
