import { lazy } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'

export type Chapter = {
  id: string
  title: string
  subtitle: string
  group: string
  Component: LazyExoticComponent<ComponentType>
}

const l = <K extends string>(loader: () => Promise<Record<string, ComponentType>>, name: K) =>
  lazy(() => loader().then((m) => ({ default: m[name] })))

export const chapters: Chapter[] = [
  { id: 'intro',       title: '왜 하드웨어부터인가',    subtitle: '지도',              group: '시작',        Component: l(() => import('./0-intro'),          'IntroChapter') },

  { id: 'transistor',  title: '트랜지스터',              subtitle: '스위치 하나',       group: '하드웨어',    Component: l(() => import('./1-transistor'),      'TransistorChapter') },
  { id: 'logic-gate',  title: '논리 게이트',             subtitle: '스위치의 조합',     group: '하드웨어',    Component: l(() => import('./2-logic-gate'),      'LogicGateChapter') },
  { id: 'cpu-gpu',     title: 'CPU vs GPU',              subtitle: '왜 병렬이 필요한가', group: '하드웨어',   Component: l(() => import('./3-cpu-gpu'),         'CpuGpuChapter') },
  { id: 'memory',      title: '메모리 계층',             subtitle: '레지스터부터 HBM까지', group: '하드웨어', Component: l(() => import('./4-memory'),          'MemoryChapter') },
  { id: 'matmul',      title: '행렬 곱과 텐서 코어',      subtitle: 'MAC이 모든 것이다', group: '하드웨어',    Component: l(() => import('./5-matmul'),          'MatMulChapter') },
  { id: 'precision',   title: '수 표현과 양자화',        subtitle: 'FP32/FP16/INT8',    group: '하드웨어',    Component: l(() => import('./6-precision'),       'PrecisionChapter') },

  { id: 'neuron',      title: '뉴런과 신경망',           subtitle: '가중합과 활성화',   group: '신경망',      Component: l(() => import('./7-neuron'),          'NeuronChapter') },
  { id: 'training',    title: '학습과 역전파',            subtitle: '손실·기울기·SGD',   group: '신경망',      Component: l(() => import('./7b-training'),       'TrainingChapter') },
  { id: 'transformer', title: '트랜스포머 전체 지도',    subtitle: '블록 다이어그램',   group: '신경망',      Component: l(() => import('./8-transformer'),     'TransformerChapter') },

  { id: 'tokenizer',   title: '① 토크나이저',            subtitle: '문자→정수',         group: 'LLM 파이프라인', Component: l(() => import('./9-tokenizer'),   'TokenizerChapter') },
  { id: 'embedding',   title: '② 임베딩',                subtitle: '정수→벡터',         group: 'LLM 파이프라인', Component: l(() => import('./10-embedding'),  'EmbeddingChapter') },
  { id: 'attention',   title: '③ 어텐션',                subtitle: 'Q·Kᵀ / √d',         group: 'LLM 파이프라인', Component: l(() => import('./11-attention'),  'AttentionChapter') },
  { id: 'mlp',         title: '④ MLP / FFN',             subtitle: '단어별 비선형 변환', group: 'LLM 파이프라인', Component: l(() => import('./12-mlp'),        'MlpChapter') },
  { id: 'sampling',    title: '⑤ 로짓과 샘플링',         subtitle: 'softmax·temperature', group: 'LLM 파이프라인', Component: l(() => import('./13-sampling'), 'SamplingChapter') },

  { id: 'full',        title: '전체 흐름',                subtitle: '전자→토큰',         group: '통합',        Component: l(() => import('./14-full-pipeline'),  'FullPipelineChapter') },
]
