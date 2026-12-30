import { Warmup } from './study/Warmup'
import { workshops, workshopSteps, workshopTasks } from './workshops'
import { pending, type RecordState } from './workshopState'
import type { BpeState } from './Bpe'
import type { CleanState } from './Clean'
import type { DecoderState } from './Decoder'
import type { BlockState } from './Block'
import type { PositionState } from './Position'
import type { HeadsState } from './Heads'
import type { MaskState } from './Mask'
import type { AttentionState } from './Attention'
import type { QState } from './Qkv'
import type { LogState } from './LogPractice'
import type { LanguageState } from './LanguagePractice'
import type { OptimizationState } from './OptimizationPractice'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { SupportStart, SupportEnd, SupportRecord, type Support } from './SupportPractice'
import { TimingPractice, TimingRecord, type Timing } from './TimingPractice'
import { DayOne } from './DayOne'
import { ChatCode, FirstAttempt, Review, type Mission } from './Mission'
import { Artwork } from './Artwork'
import { GuessToken, TokenLab, type Start } from './Prologue'
import { FirstPractice } from './FirstPractice'
import './journey.css'
import './usability.css'
import { episodes } from './story/chapters'
import { PageShortcuts } from './PageShortcuts'

import { initial as neuronDefaults } from './neuronData'
import type { TrainingState } from './TrainingPractice'
import type { Confidence } from './ConfidencePractice'
import type { VersionState } from './VersionPractice'
import type { DispatchState } from './DispatchPractice'
import type { Batch } from './BatchPractice'
import type { Triage } from './Triage'
import type { AssessmentState } from './Assessment'
import type { Release } from './ReleasePractice'
import { chapterAt, roadmapUrl, routes, url } from './routes'
const ReleasePractice = lazy(() => import('./ReleasePractice'))
const Trigram = lazy(() => import('./Trigram'))
const Principles = lazy(() => import('./Principles'))
const FieldNote = lazy(() => import('./FieldNote'))
const Theory = lazy(() => import('./Theory'))
const Story = lazy(() => import('./story/Story'))
const Workshop = lazy(() => import('./Workshop'))
const Bpe = lazy(() => import('./Bpe'))
const Clean = lazy(() => import('./Clean'))
const Decoder = lazy(() => import('./Decoder'))
const Block = lazy(() => import('./Block'))
const Position = lazy(() => import('./Position'))
const Heads = lazy(() => import('./Heads'))
const Mask = lazy(() => import('./Mask'))
const Attention = lazy(() => import('./Attention'))
const Qkv = lazy(() => import('./Qkv'))
const Rnn = lazy(() => import('./Rnn'))
const Language = lazy(() => import('./Language'))
const Optimizer = lazy(() => import('./Optimizer'))
const Backprop = lazy(() => import('./Backprop'))
const Softmax = lazy(() => import('./Softmax'))
const Embedding = lazy(() => import('./Embedding'))
const Mlp = lazy(() => import('./Mlp'))
const Matrix = lazy(() => import('./Matrix'))
const Neuron = lazy(() => import('./Neuron'))
const Evaluation = lazy(() => import('./Evaluation'))

const titles = [
  '이 답변은 어떻게 만들어질까요?',
  '다음에 올 말은 무엇일까요?',
  '한 토큰씩, 답변이 만들어집니다.',
  '메모장 자동 완성 구현하기',
  '“나는” 다음에 더 자주 나온 말은?',
  '네 문장이 추천 단어가 되기까지',
  '데이터를 바꾸면 추천도 달라질까요?',
  '어제와 오늘을 구분할 수 있을까요?',
  '시간에 따라 달라지는 자동 완성',
  '두 토큰을 묶어 확률표 만들기',
  '같은 메모, 두 모델의 추천',
  '학습한 적 없는 문장 처리하기',
  '메모장에 문장 초안 생성 기능 추가하기',
  '확률에 따라 한 단어씩 이어 쓰기',
  '같은 입력으로 두 생성 방식 비교하기',
  '출력 예산 안에서 초안 제공하기',
  '메모장 자동 완성 평가하기',
  '고객이 쓴 단어에 얼마나 높은 확률을 줬을까요?',
  '학습 메모와 새 메모에서 두 모델 비교하기',
  '추천 모델의 출시 범위 결정하기',
  '뉴런 하나로 메모장 추천 조정하기',
  '두 입력에서 추천어가 나오기까지',
  '가중치와 편향으로 추천 바꾸기',
  '같은 설정으로 네 입력 검사하기',
  '메모장 추천 후보 세 개를 한 번에 계산하기',
  '세 뉴런의 가중치를 행렬로 묶기',
  '한 줄로 세 점수 계산하기',
  '요청 수에 맞는 계산 장치 고르기',
  'MLP로 두 단서가 다를 때만 귤 추천하기',
  '은닉층에서 두 방향의 차이 계산하기',
  '활성화 함수 한 줄 비교하기',
  '세 모델로 네 가지 입력 검사하기',
  '토큰 임베딩으로 다음 단어 추천하기',
  '토큰 두 개로 입력 벡터 만들기',
  '벡터를 연결해 두 후보 채점하기',
  '잘못 읽은 단어와 미등록 단어 구분하기',
  'Softmax로 다음 단어 확률 계산하기',
  '점수에서 확률과 손실까지 추적하기',
  '확률 구간에서 다음 단어 뽑기',
  '고객이 쓴 단어의 확률로 추천 평가하기',
  '순전파와 역전파로 추천 가중치 조정하기',
  '손실에서 가중치까지 기울기 따라가기',
  '역전파 결과로 가중치 한 번 갱신하기',
  '같은 메모와 새 메모의 손실 비교하기',
  '메모장 추천기의 학습 설정 고르기',
  'Adam으로 지난 기울기 반영하기',
  '갱신 규칙 한 줄 바꿔 보기',
  '같은 네 번의 갱신으로 두 설정 검증하기',
  '메모장에 신경망 언어 모델 연결하기',
  '생성기와 평가기에 같은 버전 연결하기',
  'Trigram과 신경망을 같은 메모로 채점하기',
  '다음 주 메모에도 교체 기준 적용하기',
  'RNN으로 메모의 앞 문장 기억하기',
  '토큰마다 기억을 한 칸씩 전달하기',
  '이전 상태를 읽는 한 줄 연결하기',
  '같은 단서를 앞뒤로 옮겨 거리의 영향 확인하기',
  'Q·K·V로 메모의 근거 찾기',
  '두 근거 중 질문에 맞는 행 고르기',
  '세 투영 행렬의 연결 확인하기',
  '같은 로그에 다시 질문하기',
  'Self-Attention으로 메모의 단서 모으기',
  '점수를 가중치로 바꿔 증빙 확인하기',
  '가중합을 만드는 코드 검증하기',
  '같은 장애 로그에서 잡음만 덜어내기',
  '인과 마스크로 미래 단어 가리기',
  '다음 단어를 가리고 가중치 비교하기',
  'Softmax 앞에 마스크 연결하기',
  '예측 시각을 지킨 점수로 배포 판단하기',
  '멀티 헤드 어텐션으로 두 근거 결합하기',
  '같은 질문을 두 헤드로 나눠 읽기',
  '헤드별 가중합을 모아 출력 만들기',
  '두 근거를 원문과 대조해 채택하기',
  '위치 정보와 RoPE로 기록 순서 읽기',
  '위치 신호를 더하거나 벡터를 회전하기',
  '키와 질문에 같은 위치 규칙 연결하기',
  '측정 순서로 최신 값과 방향 검증하기',
  'Transformer 블록으로 운영 메모 요약하기',
  '정규화와 두 잔차 경로 따라가기',
  '블록 안에서 빠진 연결 찾기',
  '누락된 항목으로 요약 버전 판단하기',
  '디코더로 운영 메모 한 토큰씩 생성하기',
  '블록 출력으로 다음 토큰 고르기',
  '어휘 투영과 입력 갱신 연결하기',
  '생성이 멈춘 위치로 인계 판단하기',
  '데이터 정제로 파일 추천기 평가하기',
  '출처와 원본 번호로 사본 걸러내기',
  '분할 전에 출처와 중복 검사하기',
  '처음 보는 원본으로 평가표 다시 만들기',
  'BPE로 메모와 코드의 토큰 수 계산하기',
  '자주 붙는 바이트 쌍에 새 ID 붙이기',
  '배운 규칙을 새 메모에 적용하기',
  '답변 공간을 남기고 검토 요청 다시 나누기',
  ...workshopSteps.map((s) => s.title),
]
const tasks = {
  bpe: {
    phases: ['첫 요청', '쌍 병합', '코드 검증', '한도 비교'],
    purpose: [
      '',
      '학습용 메모에서 가장 자주 등장한 쌍을 하나씩 합치고 새 요청의 길이가 줄어드는지 확인합니다.',
      'bpe.py 18행에서 규칙 적용 순서를 바꿔 토큰 ID와 입력 길이를 비교합니다.',
      '같은 세 요청을 다시 묶고 두 토크나이저에서 한도 초과와 경로 누락을 확인합니다.',
    ],
  },
  clean: {
    phases: ['첫 평가', '자료 정제', '코드 검증', '재평가'],
    purpose: [
      '',
      '출처와 중복 검사를 따로 켜서 학습에 쓰인 원본과 사용 범위가 불분명한 문서를 찾습니다.',
      'notes.jsonl의 한 행이 clean.py의 8행과 10행을 거쳐 학습·평가 목록에 들어가는지 확인합니다.',
      '같은 추천기의 결과를 유지하고 평가 문서만 다시 골라 누락과 중복을 대조합니다.',
    ],
  },
  decoder: {
    phases: ['첫 생성', '토큰 선택', '코드 검증', '종료 판정'],
    purpose: [
      '',
      '세 좌표에서 여섯 후보의 점수를 구하고 한 토큰씩 붙여 다음 입력과 출력이 어떻게 달라지는지 봅니다.',
      'decoder.py의 4행과 23행을 따로 바꿔 같은 단어를 반복하는 두 원인을 구별합니다.',
      '모델을 고정하고 생성 한도만 바꿔 필수 문구와 종료 신호가 남았는지 확인합니다.',
    ],
  },
  block: {
    phases: ['첫 요약', '경로 추적', '코드 검증', '누락 비교'],
    purpose: [
      '',
      '먼저 C에서 입력을 다시 더하는 지점(잔차 연결)을 찾으세요. A에서는 첫 덧셈이 빠집니다. 같은 메모에서 두 수치와 관계가 어떻게 달라지는지 보세요.',
      'block.py에서 6·11·14·15행을 하나씩 바꿔 정규화와 잔차, MLP가 요약에 주는 영향을 확인합니다.',
      '입력은 그대로 두고 버전만 바꿔 같은 원문에서 누락된 항목을 비교합니다.',
    ],
  },
  position: {
    phases: ['첫 메모', '위치 비교', '코드 검증', '순서 검증'],
    purpose: [
      '',
      '먼저 두 위치를 함께 두 칸 옮겨 보세요. 같은 자리끼리 곱해 더한 값(내적)이 어떻게 달라지는지 절대 위치와 회전 방식(RoPE)에서 비교하세요. 마지막으로 순서만 뒤집어 보세요.',
      'position.py의 11·12행을 바꿔 위치 신호를 빼거나 질문만 회전할 때 생기는 오류를 찾습니다.',
      '같은 두 기록으로 최신 값과 변화 방향을 검증한 뒤 다른 서비스의 배포 기록을 판정합니다.',
    ],
  },
  heads: {
    phases: ['첫 요청', '헤드 분리', '출력 결합', '원문 대조'],
    purpose: [
      '',
      '응답 시간은 고정하고 대기열만 바꿔 두 근거를 따로 읽는지 검사합니다.',
      'heads.py의 5행과 13행을 각각 바꿔 읽기와 출력 결합 중 어디서 단서가 사라지는지 확인합니다.',
      '사건 E의 두 수치와 출처를 확인하고 인용 수와 입력 예산으로 업무에 쓸 답변을 고릅니다.',
    ],
  },
  mask: {
    phases: ['첫 평가', '미래 차단', '코드 검증', '배포 판단'],
    purpose: [
      '',
      '사후 보고를 먼저 본 경보가 왜 위험한지 네 단어로 재현합니다. 마지막 단어만 바꿔 앞쪽 출력에 정답이 새어 들어오는지 확인하세요.',
      'mask.py의 7행을 바꿔 미래 위치의 가중치를 0으로 만들고 남은 가중치의 합을 확인합니다.',
      '예측 시각 뒤에 작성된 자료를 찾아 배포 평가에서 제외하고 새 사건에 적용합니다.',
    ],
  },
  attention: {
    phases: ['첫 발췌', '가중합', '코드 검증', '인용 비교'],
    purpose: [
      '',
      '장애 로그의 잡음이 인용을 바꾸는 원리를 증빙 메모에서 재현합니다. 무관한 문장을 추가해 가중치와 최종 제안을 비교하세요.',
      'attention.py의 7행과 9행을 따로 바꿔 점수 조정과 정규화의 역할을 확인합니다.',
      '같은 질문과 표준 계산으로 원인·증상 인용 수와 입력량을 비교합니다.',
    ],
  },
  qkv: {
    phases: ['첫 질문', '세 투영', '코드 비교', '근거 검증'],
    purpose: [
      '',
      '증빙과 저장 여부를 묻는 메모로 옮겨 갑니다. 질문(Q)과 각 행의 단서(K)를 비교해 행을 고른 뒤, 그 행에서 읽어 온 내용(V)을 확인하세요.',
      'qkv.py에서 4행과 5행을 각각 바꿔 잘못된 인용이 생기는 이유를 찾습니다.',
      '정상 투영으로 돌아가 질문만 바꿔 원인 회수와 입력 예산을 검증합니다.',
    ],
  },
  rnn: {
    phases: ['입력 범위', '상태 전달', '코드 비교', '거리 검증'],
    purpose: [
      '',
      '증빙을 읽고 남긴 숫자가 다음 단어의 입력과 어떻게 합쳐지는지 확인합니다.',
      'rnn.py의 7행에서 이전 상태를 빼고 넣으며 결재 제안에 앞 문장이 반영되는지 검사합니다.',
      '증빙부터 결재 제안까지 거리가 늘어날 때 기억이 얼마나 남는지 비교합니다.',
    ],
  },
  language: {
    phases: ['단어 생성', '코드 연결', '모델 비교', '교체 검증'],
    purpose: [
      '',
      'generate.py의 10행을 바꿔 고객이 보는 추천과 검증 손실이 같은 모델에서 나오는지 확인합니다.',
      '같은 네 문장에서 추천이 맞은 횟수와 정답에 준 확률을 따로 비교합니다.',
      '검증 메모로 고른 추천기가 다른 시기에도 네 건 중 세 건 이상을 맞히는지 검사합니다.',
    ],
  },
  optimizer: {
    phases: ['경사하강법', 'Adam', '코드 비교', '안정성 검증'],
    purpose: [
      '',
      '학습률을 고정하고 1회와 2회를 비교하세요. 기울기의 이동 평균으로 방향을, 제곱의 이동 평균으로 보폭을 어떻게 조절하는지 살펴보세요.',
      'optimizer.py의 8행에서 두 규칙을 전환합니다. 1회는 입력이 같고 2회부터는 앞선 갱신 결과도 달라집니다.',
      '학습률을 고정하고 두 규칙의 검증 손실이 얼마나 크게 오르는지 비교합니다.',
    ],
  },
  backprop: {
    phases: ['순전파', '역전파', '코드 추적', '갱신 검증'],
    purpose: [
      '',
      '먼저 정상 전달에서 기울기의 부호로 손실을 줄일 방향을 찾으세요. 그다음 전달을 끊고 어느 칸부터 0이 되는지 보세요.',
      '순전파에서 저장한 값을 역전파에 다시 쓰고, 전달이 끊기면 왜 추천이 바뀌지 않는지 확인합니다.',
      '가중치 하나를 갱신한 뒤 학습에 사용하지 않은 메모에서도 추천이 나아졌는지 확인합니다.',
    ],
  },
  softmax: {
    phases: ['점수와 확률', '코드 추적', '샘플링', '정답 손실'],
    purpose: [
      '',
      '각 점수에서 최댓값을 빼고 지수 함수로 양수로 바꿉니다. 각 값을 전체 합으로 나눈 뒤 정답의 확률을 찾으세요.',
      '메모장이 1위만 보여 줄 때와 여섯 토큰의 확률을 따라 하나를 뽑을 때를 비교합니다.',
      '검증 메모 네 건에 같은 분포를 적용합니다. 높은 확률로 틀린 추천이 평균 손실에 미치는 영향을 확인합니다.',
    ],
  },
  embedding: {
    phases: ['단어와 ID', '임베딩 표', '코드 추적', '버전 검사'],
    purpose: [
      '',
      '두 토큰의 번호로 임베딩 표에서 각각 한 행을 찾습니다. 두 벡터를 붙여 추천기의 입력을 만듭니다.',
      '같은 모델에서 변환기만 바꿔 읽은 행과 후보 점수, 추천 단어가 어떻게 달라지는지 확인합니다.',
      '버전을 맞추면 고칠 수 있는 오류와 원문 확인이 필요한 오류를 나눠 지원팀의 배정 기준을 정합니다.',
    ],
  },
  mlp: {
    phases: ['선형 한계', '은닉층', '코드 비교', '추천 검사'],
    purpose: [
      '',
      '서로 다른 두 단서를 구분하기 위해 두 방향의 차이를 계산하고 음수를 0으로 바꿔 봅니다.',
      '같은 입력과 가중치를 두고 mlp.py의 5행만 바꿔 추천이 달라지는 이유를 확인합니다.',
      '네 조합에서 어떤 모델이 목표를 만족하는지 검사하고 같은 조건이 필요한 문의 배정에 적용합니다.',
    ],
  },
  matrix: {
    phases: ['입력 벡터', '가중치 행렬', '코드 구현', '병렬 처리'],
    purpose: [
      '',
      '행 하나가 과일 하나를 담당합니다. 귤의 가중치를 바꿔 어느 점수와 추천이 달라지는지 확인합니다.',
      '같은 입력과 가중치를 행렬 곱으로 계산하고, 직접 구한 점수와 추천이 일치하는지 확인합니다.',
      '서로 독립적인 점수 계산을 동시에 처리할 때 준비 시간과 계산 시간이 어떻게 달라지는지 비교합니다.',
    ],
  },
  neuron: {
    phases: ['입력 선택', '점수 코드', '가중치 조정', '추천 검사'],
    purpose: [
      '',
      '메모와 직전 선택을 숫자로 바꾸고, 두 값을 조합한 점수가 어떤 추천으로 이어지는지 따라갑니다.',
      '한 번에 한 값만 바꾸면서 두 단서가 고객에게 보이는 추천에 미치는 영향을 비교합니다.',
      '같은 가중치가 여러 입력에 쓰입니다. 한 사례에 맞춘 조정이 다른 추천도 바꾸는지 검사합니다.',
    ],
  },
  evaluation: {
    phases: ['데이터 분리', '평가 코드', '점수 비교', '출시 판단'],
    purpose: [
      '',
      '먼저 한 건에서 실제로 쓴 단어의 확률을 찾으세요. 확률이 낮을수록 커지는 벌점이 손실입니다. 각 건의 손실을 구한 뒤 평균을 내세요.',
      '두 모델의 확률표는 그대로 두고 채점할 메모만 바꿔 추천 성능을 비교합니다.',
      '새 메모에서 앞선 모델을 다른 입력에도 적용할 근거가 충분한지 판단합니다.',
    ],
  },
  sampling: {
    phases: ['선택 규칙', '코드 구현', '초안 비교', '출력 예산'],
    purpose: [
      '',
      '직접 고르던 추천어를 메모장이 대신 뽑고, 바뀐 문맥으로 다음 단어를 다시 고르게 합니다.',
      '모델과 입력을 고정하고 토큰을 고르는 방식만 바꿔 완성된 메모를 비교합니다.',
      '여러 초안을 요청할 때 생성 횟수와 중복 처리 규칙을 결정합니다.',
    ],
  },
  'day-one': {
    phases: ['과제 확인', '데이터 확인', '코드 구현', '추천 검증', '한계 찾기'],
    purpose: [
      '',
      '추천 후보를 정하기 위해 ‘나는’ 바로 뒤에 어떤 단어가 나오는지 살펴봅니다.',
      '메모장에 표시할 후보의 순서를 정하기 위해 단어별 확률을 구합니다.',
      '추천 코드는 그대로 두고 학습 문장만 바꿔 추천되는 단어를 확인합니다.',
      '같은 단어로 끝나는 두 입력을 비교해 자동 완성이 놓치는 단서를 찾습니다.',
    ],
  },
  trigram: {
    phases: ['요구사항', '코드 구현', '추천 검증', '예외 처리'],
    purpose: [
      '',
      '메모장에서 ‘어제 나는’과 ‘오늘 나는’에 서로 다른 단어를 추천하도록 시간별로 확률을 계산합니다.',
      '‘어제’와 ‘오늘’을 바꿔 보며 새 모델에서만 첫 추천이 달라지는지 확인합니다.',
      '학습에 없던 ‘내일 나는’에도 추천을 제공하려면 어떻게 해야 할까요?',
    ],
  },
}
const missionSteps = ['첫 시도', '내부 구현', '재도전', '전후 분석', '새 업무']

type GuidedAttempt = {
  first?: number | number[]
  forecast?: number
  cause?: number
  initialDecision?: number
  retry?: number | number[] | string[]
  decision?: number
  transfer?: number
}

function guideChoice(route: string, step: number, attempt: GuidedAttempt) {
  const { first, forecast, cause, initialDecision, retry, decision, transfer } = attempt
  const ready = cause !== undefined && (route !== 'mask' || initialDecision !== undefined)
  if (step === 0) {
    if (route === 'bpe' && forecast === undefined) return '한 번에 보낼 수 있는 요청 수를 예상하세요.'
    if (route === 'clean' && forecast === undefined) return '새 문서의 적중률을 예상하세요.'
    if (first === undefined) return '첫 시도에서 사용할 입력이나 설정을 고르세요.'
    if (route === 'mask' && initialDecision === undefined) return '첫 평가 점수로 배포할지 결정하세요.'
    return ready ? '' : '첫 결과를 보고 원인을 예상하세요.'
  }
  if (!ready) return '첫 시도 기록이 필요합니다. 위의 시작 링크에서 선택을 남겨 주세요.'
  if (retry === undefined) {
    if (route === 'attention') return '로그를 한 행 이상 선택하고 발췌 전후를 비교하세요.'
    if (route === 'clean') return '평가 문서를 한 건 이상 선택하고 같은 추천기로 비교하세요.'
    return '같은 업무에 다시 적용할 방식을 고르세요.'
  }
  if (decision === undefined) return '전후 결과를 보고 채택 또는 보류를 결정하세요.'
  return transfer === undefined ? '새 업무에서 어떻게 처리할지 선택하세요.' : ''
}

export function Journey({ scene }: { scene: number }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [mission, setMission] = useState<Mission>({})
  const update = (change: Mission) => setMission((previous) => ({ ...previous, ...change }))
  const phase = scene === 2 ? mission.phase : undefined
  const missionStep = phase ? { retry: 2, analysis: 3, transfer: 4, finish: 4 }[phase] : Math.min(scene, 1)
  function reset() {
    if (!window.confirm('첫 선택과 재도전, 분석 기록을 지우고 다시 시작할까요?')) return
    setMission({})
    choose(null)
    setBranch(null)
    rememberTrace(0)
    window.location.assign(url(0))
  }
  const [choice, choose] = useState<Start | null>(null)
  const [support, setSupport] = useState<Support>({})
  const changeSupport = (patch: Support) => setSupport((prev) => ({ ...prev, ...patch }))
  const [guess, setGuess] = useState('')
  const [extra, setExtra] = useState(false)
  const [visited, setVisited] = useState({ current: scene, previous: -1 })
  if (visited.current !== scene) {
    setVisited({ current: scene, previous: visited.current })
  }
  const [branch, setBranch] = useState<Start | null>(null)
  const [traceFrame, rememberTrace] = useState(0)
  const [codeFrame, rememberCode] = useState(0)
  const [triFrame, rememberTri] = useState(0)
  const [sampleFrame, rememberSample] = useState(0)
  const [evalFrame, rememberEval] = useState(0)
  const [neuronFrame, rememberNeuron] = useState(0)
  const [matrixFrame, rememberMatrix] = useState(0)
  const [mlpFrame, rememberMlp] = useState(0)
  const [embeddingFrame, rememberEmbedding] = useState(0)
  const [softmaxFrame, rememberSoftmax] = useState(0)
  const [backpropFrame, rememberBackprop] = useState(0)
  const workshopStart = routes.indexOf(workshops[0].id)
  const current = workshopSteps[scene - workshopStart]
  const [records, setRecords] = useState<Record<string, RecordState>>({})
  const record = current ? records[current.lab.id] ?? {} : {}
  const changeWorkshop = (patch: RecordState) =>
    setRecords((old) => ({ ...old, [current.lab.id]: { ...old[current.lab.id], ...patch } }))
  const bpeStart = routes.indexOf('bpe')
  const [bpe, setBpe] = useState<BpeState>({})
  const changeBpe = (patch: BpeState) => setBpe((old) => ({ ...old, ...patch }))
  const cleanStart = routes.indexOf('clean')
  const [cleanState, setCleanState] = useState<CleanState>({})
  const changeClean = (patch: CleanState) => setCleanState((old) => ({ ...old, ...patch }))
  const decoderStart = routes.indexOf('decoder')
  const [decoder, setDecoder] = useState<DecoderState>({})
  const changeDecoder = (patch: DecoderState) => setDecoder((old) => ({ ...old, ...patch }))
  const blockStart = routes.indexOf('block')
  const [block, setBlock] = useState<BlockState>({})
  const changeBlock = (patch: BlockState) => setBlock((old) => ({ ...old, ...patch }))
  const positionStart = routes.indexOf('position')
  const [position, setPosition] = useState<PositionState>({})
  const changePosition = (patch: PositionState) => setPosition((old) => ({ ...old, ...patch }))
  const headsStart = routes.indexOf('heads')
  const [heads, setHeads] = useState<HeadsState>({})
  const changeHeads = (patch: HeadsState) => setHeads((old) => ({ ...old, ...patch }))
  const maskStart = routes.indexOf('mask')
  const [mask, setMask] = useState<MaskState>({})
  const changeMask = (patch: MaskState) => setMask((old) => ({ ...old, ...patch }))
  const attentionStart = routes.indexOf('attention')
  const [attention, setAttention] = useState<AttentionState>({})
  const changeAttention = (patch: AttentionState) => setAttention((old) => ({ ...old, ...patch }))
  const qkvStart = routes.indexOf('qkv')
  const [query, setQuery] = useState<QState>({})
  const changeQuery = (patch: QState) => setQuery((old) => ({ ...old, ...patch }))
  const rnnStart = routes.indexOf('rnn')
  const [logState, setLogState] = useState<LogState>({})
  const changeLog = (patch: LogState) => {
    if (patch.first !== undefined || patch.retry) {
      setAttention({})
      setQuery({})
    }
    setLogState((old) => ({ ...old, ...patch }))
  }
  const rnnIntro = scene === rnnStart && logState.cause === undefined
  const rnnEnd = scene === routes.indexOf('rnn-check')
  const rnnStage = rnnEnd ? logState.stage : undefined
  const rnnScreen = rnnIntro ? (logState.first !== undefined ? 'cause' : 'first') : rnnStage
  function resetLog() {
    if (!window.confirm('RNN 실습과 연결된 Q·K·V 및 Self-Attention 기록을 초기화할까요?')) return
    setAttention({})
    setQuery({})
    setLogState({})
    window.location.assign(url(rnnStart))
  }
  const languageStart = routes.indexOf('language')
  const [language, setLanguage] = useState<LanguageState>({})
  const changeLanguage = (patch: LanguageState) => setLanguage((old) => ({ ...old, ...patch }))
  const languageIntro = scene === languageStart && language.cause === undefined
  const languageEnd = scene === routes.indexOf('language-check')
  const languageStage = languageEnd ? language.stage : undefined
  const languageScreen = languageIntro ? (language.first ? 'cause' : 'first') : languageStage
  function resetLanguage() {
    if (!window.confirm('신경망 언어 모델 실습만 초기화할까요?')) return
    setLanguage({})
    window.location.assign(url(languageStart))
  }
  const optimizerStart = routes.indexOf('optimizer')
  const [optimization, setOptimization] = useState<OptimizationState>({})
  const changeOptimization = (patch: OptimizationState) => setOptimization((old) => ({ ...old, ...patch }))
  const optimizerIntro = scene === optimizerStart && optimization.cause === undefined
  const optimizerEnd = scene === routes.indexOf('optimizer-check')
  const optimizerStage = optimizerEnd ? optimization.stage : undefined
  const optimizerScreen = optimizerIntro ? (optimization.first ? 'cause' : 'first') : optimizerStage
  function resetOptimization() {
    if (!window.confirm('최적화 실습만 초기화할까요?')) return
    setOptimization({})
    window.location.assign(url(optimizerStart))
  }
  const backpropStart = routes.indexOf('backprop')
  const [training, setTraining] = useState<TrainingState>({})
  const changeTraining = (patch: TrainingState) => setTraining((old) => ({ ...old, ...patch }))
  const backpropIntro = scene === backpropStart && training.cause === undefined
  const backpropEnd = scene === routes.indexOf('backprop-check')
  const backpropStage = backpropEnd ? training.stage : undefined
  const backpropScreen = backpropIntro ? (training.first ? 'cause' : 'first') : backpropStage
  function resetTraining() {
    if (!window.confirm('순전파와 역전파 실습 기록을 초기화할까요? Softmax 기록은 유지합니다.')) return
    setTraining({})
    rememberBackprop(0)
    window.location.assign(url(backpropStart))
  }
  const softmaxStart = routes.indexOf('softmax')
  const [confidence, setConfidence] = useState<Confidence>({})
  const changeConfidence = (patch: Confidence) => setConfidence((old) => ({ ...old, ...patch }))
  const softmaxIntro = scene === softmaxStart && confidence.cause === undefined
  const softmaxEnd = scene === routes.indexOf('softmax-loss')
  const softmaxStage = softmaxEnd ? confidence.stage : undefined
  const softmaxScreen = softmaxIntro ? (confidence.first ? 'cause' : 'first') : softmaxStage
  function resetConfidence() {
    if (!window.confirm('Softmax 실습 기록을 초기화할까요? 앞선 실습 기록은 유지합니다.')) return
    setConfidence({})
    rememberSoftmax(0)
    window.location.assign(url(softmaxStart))
  }
  const embeddingStart = routes.indexOf('embedding')
  const [version, setVersion] = useState<VersionState>({})
  const changeVersion = (patch: VersionState) => setVersion((old) => ({ ...old, ...patch }))
  const embeddingIntro = scene === embeddingStart && version.cause === undefined
  const embeddingEnd = scene === routes.indexOf('embedding-check')
  const embeddingStage = embeddingEnd ? version.stage : undefined
  const embeddingScreen = embeddingIntro ? (version.first ? 'cause' : 'first') : embeddingStage
  function resetVersion() {
    if (!window.confirm('임베딩 실습의 선택과 기록을 초기화할까요? MLP 기록은 유지합니다.')) return
    setVersion({})
    rememberEmbedding(0)
    window.location.assign(url(embeddingStart))
  }
  const mlpStart = routes.indexOf('mlp')
  const [dispatch, setDispatch] = useState<DispatchState>({})
  const changeDispatch = (patch: DispatchState) => setDispatch((old) => ({ ...old, ...patch }))
  const mlpIntro = scene === mlpStart && dispatch.cause === undefined
  const mlpEnd = scene === routes.indexOf('mlp-check')
  const mlpStage = mlpEnd ? dispatch.stage : undefined
  const mlpScreen = mlpIntro ? (dispatch.first ? 'cause' : 'first') : mlpStage
  function resetDispatch() {
    if (!window.confirm('MLP 실습의 설정과 문의 배정 기록을 초기화할까요?')) return
    setDispatch({})
    rememberMlp(0)
    window.location.assign(url(mlpStart))
  }
  const matrixStart = routes.indexOf('matrix')
  const neuronStart = routes.indexOf('neuron')
  const evalStart = routes.indexOf('evaluation')
  const back = visited.previous > scene
  const first = scene === 0
  const dayOne = routes.indexOf('day-one')
  const triStart = routes.indexOf('trigram')
  const contextScene = routes.indexOf('context')
  const supportStart = scene === dayOne && support.cause === undefined
  const supportStage = scene === contextScene ? support.stage : undefined
  const bigram = scene >= dayOne && scene <= contextScene
  const supportScreen = supportStart ? (support.first ? 'cause' : 'first') : supportStage
  function resetSupport() {
    if (!window.confirm('접속 문의의 첫 시도, 재도전과 응용 기록을 지울까요?')) return
    setSupport({})
    setExtra(false)
    setGuess('')
    rememberCode(0)
    window.location.assign(url(dayOne))
  }
  const sampleStart = routes.indexOf('sampling')
  const [timing, setTiming] = useState<Timing>({})
  const changeTiming = (patch: Timing) => setTiming((prev) => ({ ...prev, ...patch }))
  const trigram = scene >= triStart && scene < sampleStart
  const unseen = scene === routes.indexOf('unseen')
  const timingStart = scene === triStart && timing.cause === undefined
  const timingStage = unseen ? timing.stage : undefined
  const [release, setRelease] = useState<Release>({})
  const changeRelease = (patch: Release) => setRelease((prev) => ({ ...prev, ...patch }))
  const sampling = scene >= sampleStart && scene < evalStart
  const budget = scene === routes.indexOf('sampling-budget')
  const releaseStart = scene === sampleStart && !release.first
  const releaseStage = budget ? release.stage : undefined
  const releaseScreen = releaseStart ? (release.pending ? 'cause' : 'first') : releaseStage
  const [assessment, setAssessment] = useState<AssessmentState>({})
  const changeAssessment = (patch: AssessmentState) => setAssessment((old) => ({ ...old, ...patch }))
  const evaluating = scene >= evalStart && scene < neuronStart
  const evaluationEnd = scene === routes.indexOf('evaluation-release')
  const assessmentStart = scene === evalStart && assessment.cause === undefined
  const assessmentStage = evaluationEnd ? assessment.stage : undefined
  const assessmentScreen = assessmentStart ? (assessment.first ? 'cause' : 'first') : assessmentStage
  const [triage, setTriage] = useState<Triage>({})
  const changeTriage = (patch: Triage) => setTriage((old) => ({ ...old, ...patch }))
  const neuronStartScreen = scene === neuronStart && triage.cause === undefined
  const neuronEnd = scene === routes.indexOf('neuron-check')
  const neuronStage = neuronEnd ? triage.stage : undefined
  const neuronScreen = neuronStartScreen ? (triage.first ? 'cause' : 'first') : neuronStage
  function resetTriage() {
    if (!window.confirm('뉴런의 문의 분류 기록과 메모장 설정을 초기화할까요?')) return
    setTriage({})
    rememberNeuron(0)
    window.location.assign(url(neuronStart))
  }
  const [batch, setBatch] = useState<Batch>({})
  const changeBatch = (patch: Batch) => setBatch((old) => ({ ...old, ...patch }))
  const matrixIntro = scene === matrixStart && batch.cause === undefined
  const matrixEnd = scene === routes.indexOf('matrix-parallel')
  const matrixStage = matrixEnd ? batch.stage : undefined
  const matrixScreen = matrixIntro ? (batch.first ? 'cause' : 'first') : matrixStage
  function resetBatch() {
    if (!window.confirm('행렬 실습의 선택과 설정을 초기화할까요? 뉴런 기록은 유지합니다.')) return
    setBatch({})
    rememberMatrix(0)
    window.location.assign(url(matrixStart))
  }
  const showRecords = evaluationEnd && (!assessmentStage || assessmentStage === 'finish')
  const screen = timingStart
    ? timing.first
      ? 'cause'
      : 'first'
    : (timingStage ??
      supportScreen ??
      releaseScreen ??
      assessmentScreen ??
      neuronScreen ??
      matrixScreen ??
      mlpScreen ??
      embeddingScreen ??
      softmaxScreen ??
      backpropScreen ??
      optimizerScreen ??
      languageScreen ??
      rnnScreen)
  function resetAssessment() {
    if (!window.confirm('모델 평가 기록을 지우고 다시 시작할까요? 샘플링 기록은 유지합니다.')) return
    setAssessment({})
    rememberEval(0)
    window.location.assign(url(evalStart))
  }
  function resetRelease() {
    if (!window.confirm('샘플링의 첫 시도와 재도전, 테스트 이름 판정을 지울까요?')) return
    setRelease({})
    rememberSample(0)
    window.location.assign(url(sampleStart))
  }
  function resetTiming() {
    if (!window.confirm('Trigram의 시도와 분석 기록을 지울까요? Bigram 기록은 유지합니다.')) return
    setTiming({})
    rememberTri(0)
    window.location.assign(url(triStart))
  }
  const chapter = chapterAt(scene)
  const prologue = scene < dayOne
  const task = prologue
    ? null
    : scene < triStart
      ? tasks['day-one']
      : scene < sampleStart
        ? tasks.trigram
        : scene < evalStart
          ? tasks.sampling
          : scene < neuronStart
            ? tasks.evaluation
            : scene < matrixStart
              ? tasks.neuron
              : scene < mlpStart
                ? tasks.matrix
                : scene < embeddingStart
                  ? tasks.mlp
                  : scene < softmaxStart
                    ? tasks.embedding
                    : scene < backpropStart
                      ? tasks.softmax
                      : scene < optimizerStart
                        ? tasks.backprop
                        : scene < languageStart
                          ? tasks.optimizer
                          : scene < rnnStart
                            ? tasks.language
                            : scene < qkvStart
                              ? tasks.rnn
                              : scene < attentionStart
                                ? tasks.qkv
                                : scene < maskStart
                                  ? tasks.attention
                                  : scene < headsStart
                                    ? tasks.mask
                                    : scene < positionStart
                                      ? tasks.heads
                                      : scene < blockStart
                                        ? tasks.position
                                        : scene < decoderStart
                                          ? tasks.block
                                          : scene < cleanStart
                                            ? tasks.decoder
                                            : scene < bpeStart
                                              ? tasks.clean
                                              : current
                                                ? workshopTasks[current.index]
                                                : tasks.bpe
  const step = scene - chapter.start
  const history = {
    mission, support, timing, release, assessment, triage, batch, dispatch, version, confidence,
    training, optimization, language, logState, query, attention, mask, heads, position,
    block, decoder, cleanState, bpe, records,
  }
  const goal = titles[chapter.start]
  const nextLabel = task
    ? scene === routes.length - 1
      ? '기록을 지우고 다시 시작'
      : '다음 단계'
    : scene === 1
      ? '답변 생성 과정 보기'
      : '첫 개발 과제 시작하기'
  useEffect(() => {
    document.title = [
      scene < 3 ? missionSteps[missionStep] + ' · 출근길 채팅' : titles[scene],
      task && step > 0 && !screen ? goal : '',
      'AI Lab',
    ]
      .filter(Boolean)
      .join(' · ')
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
    return () => {
      document.title = 'AI Lab · AI 개발 실습실'
    }
  }, [scene, goal, task, step, phase, missionStep, mission.first, screen, supportStage, timingStage])
  const activeWorkshop = current && (step === 1 || step === 3)
    ? { ...current, trial: current.lab.trials[record.feature ?? current.experiment.feature] }
    : current
  const guidedTasks: Partial<Record<(typeof routes)[number], GuidedAttempt>> = {
    qkv: { ...query, cause: query.guess },
    attention, mask, heads, position, block, decoder, clean: cleanState, bpe,
  }
  const guided = guidedTasks[chapter.route]
  const waitMessage = current
    ? pending(step, record)
    : guided && (step === 0 || step === 3)
      ? guideChoice(chapter.route, step, guided)
      : ''
  const nextLesson = task && scene + 1 === chapter.end && chapter.end < routes.length
    ? chapterAt(chapter.end) : null
  const next = (
    <a
      className="j-action"
      href={url((scene + 1) % routes.length)}
      onClick={() => {
        if (scene === routes.length - 1) {
          setRecords({})
          setBpe({})
          setCleanState({})
          setDecoder({})
          setBlock({})
          setPosition({})
          setHeads({})
          setMask({})
          setAttention({})
          setQuery({})
          setLogState({})
          setLanguage({})
          setOptimization({})
          setTraining({})
          rememberBackprop(0)
          setConfidence({})
          rememberSoftmax(0)
          setVersion({})
          rememberEmbedding(0)
          setDispatch({})
          rememberMlp(0)
          setBatch({})
          rememberMatrix(0)
          setTriage({})
          rememberNeuron(0)
          setAssessment({})
          setRelease({})
          setTiming({})
          setSupport({})
          setMission({})
          rememberTrace(0)
          setBranch(null)
          choose(null)
          setExtra(false)
          setGuess('')
        }
      }}
    >
      {nextLesson ? '다음 실습 · ' + nextLesson.label : nextLabel} <span aria-hidden="true">→</span>
    </a>
  )
  return (
    <div className={scene === 2 ? 'journey j-reveal' : 'journey'}>
      <header>
        <a className="j-brand" href={'#book/' + chapter.route} title="이 주제의 본문으로">
          <i />
          본문
        </a>
        <a
          className="j-road-link"
          href={roadmapUrl(chapter.chapter, scene)}
          aria-label="전체 개발 로드맵"
          aria-haspopup="dialog"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M2 4 7 2l6 2 5-2v14l-5 2-6-2-5 2zM7 2v14m6-12v14" />
          </svg>
          <span>개발 </span>로드맵
        </a>
        <span className="j-location">
          {Math.ceil(chapter.chapter / 3)}부 · {String(chapter.chapter).padStart(2, '0')}장
        </span>
        <Suspense
          fallback={
            <>
              {['이론 학습', '원리 참고서', '실무 활용'].map((label) => (
                <span key={label} className="j-book j-loading" aria-hidden="true">{label}</span>
              ))}
            </>
          }
        >
          <Theory
            workshop={activeWorkshop}
            record={record}
            phase={phase}
            onOpen={
              first && !mission.first
                ? () => update({ consulted: true })
                : current && record.first === undefined
                  ? () => changeWorkshop({ consulted: true })
                : scene === bpeStart && bpe.first === undefined
                  ? () => changeBpe({ consulted: true })
                  : scene === cleanStart && cleanState.first === undefined
                    ? () => changeClean({ consulted: true })
                    : scene === decoderStart && decoder.first === undefined
                      ? () => changeDecoder({ consulted: true })
                      : scene === blockStart && block.first === undefined
                        ? () => changeBlock({ consulted: true })
                        : scene === positionStart && position.first === undefined
                          ? () => changePosition({ consulted: true })
                          : scene === headsStart && heads.first === undefined
                            ? () => changeHeads({ consulted: true })
                            : scene === maskStart && mask.first === undefined
                              ? () => changeMask({ consulted: true })
                              : scene === attentionStart && !attention.first
                                ? () => changeAttention({ consulted: true })
                                : scene === qkvStart && query.first === undefined
                                  ? () => changeQuery({ consulted: true })
                                  : scene >= rnnStart && scene < qkvStart && logState.first === undefined
                                    ? () => changeLog({ consulted: true })
                                    : scene >= languageStart && scene < rnnStart && !language.first
                                      ? () => changeLanguage({ consulted: true })
                                      : scene >= optimizerStart &&
                                          scene < languageStart &&
                                          !optimization.first
                                        ? () => changeOptimization({ consulted: true })
                                        : scene >= backpropStart && scene < optimizerStart && !training.first
                                          ? () => changeTraining({ consulted: true })
                                          : scene >= softmaxStart &&
                                              scene < backpropStart &&
                                              !confidence.first
                                            ? () => changeConfidence({ consulted: true })
                                            : scene >= embeddingStart &&
                                                scene < softmaxStart &&
                                                !version.first
                                              ? () => changeVersion({ consulted: true })
                                              : scene >= mlpStart && scene < embeddingStart && !dispatch.first
                                                ? () => changeDispatch({ consulted: true })
                                                : scene >= matrixStart && scene < mlpStart && !batch.first
                                                  ? () => changeBatch({ consulted: true })
                                                  : scene >= neuronStart &&
                                                      scene < matrixStart &&
                                                      !triage.first
                                                    ? () => changeTriage({ consulted: true })
                                                    : evaluating && !assessment.first
                                                      ? () => changeAssessment({ consulted: true })
                                                      : sampling && !release.first && !release.pending
                                                        ? () => changeRelease({ consulted: true })
                                                        : trigram && !timing.first
                                                          ? () => changeTiming({ consulted: true })
                                                          : bigram && !support.first
                                                            ? () => changeSupport({ consulted: true })
                                                            : undefined
            }
            key={scene + '-theory'}
            scene={scene}
          />
          <Principles record={record} workshop={activeWorkshop} phase={phase} key={scene} scene={scene} extra={extra} word={branch ?? choice} />
          <FieldNote record={record} workshop={activeWorkshop} phase={phase} key={routes[scene]} scene={scene} />
        </Suspense>
      </header>
      <main className={first ? 'j-intro' : prologue ? 'j-prologue' : 'j-workspace'}>
        {first && !mission.first && <Artwork />}
        <div className={task ? 'j-task-heading' : 'j-intro-heading'}>
          <div>
            <div className="j-flag">
              {chapter.label}
              <span> / </span>
              {prologue
                ? missionStep + 1 + ' of 5 · ' + missionSteps[missionStep]
                : step + 1 + ' of ' + (chapter.end - chapter.start)}
            </div>
            <h1
              ref={heading}
              tabIndex={-1}
              aria-describedby={task && step > 0 && !screen ? 'task-step' : undefined}
            >
              {prologue ? '출근길 질문에 답하는 채팅 만들기' : goal}
            </h1>
          </div>
          {task && (
            <ol className="j-phases" aria-label="개발 과제 진행 순서">
              {task.phases.map((phase, i) => (
                <li key={phase} aria-current={step === i ? 'step' : undefined}>
                  <span aria-hidden="true">{i + 1}</span>
                  {step === i && screen
                    ? {
                        first: '첫 시도',
                        cause: '원인 예상',
                        retry: '재도전',
                        pick: '초안 검증',
                        analysis: '전후 분석',
                        transfer: '새 업무',
                        finish: '응용 판정',
                      }[screen]
                    : phase}
                </li>
              ))}
            </ol>
          )}
          {task && (
            <div className="j-step-rail" aria-hidden="true">
              {task.phases.map((phase, i) => (
                <i key={phase} data-position={i === step ? 'current' : i < step ? 'earlier' : 'later'} />
              ))}
            </div>
          )}
          <PageShortcuts key={scene} />
        </div>
        {task && step > 0 && !screen && (
          <div className="j-task-step" id="task-step">
            <h2>{titles[scene]}</h2>
            <p>{task.purpose[step]}</p>
          </div>
        )}
        {(step === 1 || step === 2) && !screen && !phase && (
          <Warmup key={'warmup-' + scene} lesson={chapter.route} />
        )}
        {task && step === 0 && (
          <Suspense fallback={<p>{episodes[chapter.route].opening}</p>}>
            <Story key={chapter.route} route={chapter.route} history={history} building={!screen} />
          </Suspense>
        )}
        {first && (
          <>
            <p>{episodes.start.opening}</p>
            <FirstAttempt state={mission} update={update} reset={reset} />
            <a href={url(3)} className="j-skip">
              첫 개발 과제로 건너뛰기　↗
            </a>
          </>
        )}
        {scene === 1 && !mission.first && (
          <a href={url(0)}>기준 예시를 보고 있습니다 · 첫 시도부터 시작하기 →</a>
        )}
        {scene === 1 && <ChatCode state={mission} update={update} word={choice} />}
        {scene === 1 && mission.applied && (
          <GuessToken
            choice={choice}
            choose={(word) => {
              rememberTrace(0)
              choose(word)
              setBranch(null)
            }}
          />
        )}
        {phase && <Review key={phase} state={mission} update={update} reset={reset} />}
        {scene === 2 && !phase && (
          <div className="mission">
            <strong>개발자　/　{titles[2]}</strong>
            <p>첫 토큰을 바꾸고 마침표까지 이어 보세요. 문장이 달라져도 외부 날씨 조회는 0회입니다.</p>
            {!mission.first && <a href={url(0)}>기준 예시를 보고 있습니다 · 첫 시도부터 시작하기 →</a>}
          </div>
        )}
        {scene === 2 && !phase && (
          <TokenLab
            word={branch ?? choice ?? '우산'}
            setWord={setBranch}
            steps={{
              resume: traceFrame,
              remember: rememberTrace,
            }}
          />
        )}
        {supportStart && <SupportStart key={supportScreen} state={support} update={changeSupport} />}
        {scene === dayOne && !supportStart && (
          <>
            <p>
              개발자　/　가상 서비스에서 본 현상을 작은 모델로 재현합니다. 추천기가 어떤 단어를 읽는지
              확인하세요.
            </p>
            <DayOne />
          </>
        )}
        {supportStage && <SupportEnd key={supportStage} state={support} update={changeSupport} />}
        {scene > dayOne && scene < triStart && !supportStage && (
          <FirstPractice
            context={support.context ?? ''}
            setContext={(context) => changeSupport({ context })}
            steps={{
              resume: back ? codeFrame : null,
              remember: rememberCode,
            }}
            key={scene}
            scene={scene}
            guess={guess}
            setGuess={setGuess}
            extra={extra}
            setExtra={setExtra}
          />
        )}
        {(timingStart || timingStage) && <TimingPractice key={screen} state={timing} update={changeTiming} />}
        {trigram && !timingStart && !timingStage && !timing.first && (
          <p>
            <a href={url(triStart)}>첫 기록이 없습니다. 배포 시점 문의부터 시작하기 →</a>
          </p>
        )}
        {scene === triStart && !timingStart && (
          <p>
            개발자　/　배포 전후처럼 시간에 따라 달라지는 단서를 메모장에 적용합니다. 같은 끝말 앞에 있는
            단어를 함께 읽어 보세요.
          </p>
        )}
        {trigram && !timingStart && !timingStage && (
          <Suspense fallback={<p role="status">두 토큰 추천 실습을 불러오는 중입니다.</p>}>
            <Trigram
              onBackup={() => changeTiming({ triedBackup: true })}
              stage={scene - triStart}
              steps={{
                resume: back ? triFrame : null,
                remember: rememberTri,
              }}
            />
          </Suspense>
        )}
        {current && (
          <Suspense fallback={<p role="status">실습을 불러오는 중입니다.</p>}>
            <Workshop
              key={current.route}
              lab={current.lab}
              step={step}
              s={record}
              update={changeWorkshop}
              clean={cleanState}
              bpe={bpe}
              mission={mission}
              orders={records.tools}
            />
          </Suspense>
        )}
        {scene >= bpeStart && !current && (
          <Suspense fallback={<p role="status">BPE 실습을 불러오는 중입니다.</p>}>
            <Bpe
              stage={step}
              state={bpe}
              update={changeBpe}
              clean={cleanState}
              restart={() => {
                setBpe({})
                window.location.assign(url(bpeStart))
              }}
            />
          </Suspense>
        )}
        {scene >= cleanStart && scene < bpeStart && (
          <Suspense fallback={<p role="status">데이터 정제 실습을 불러오는 중입니다.</p>}>
            <Clean
              stage={step}
              state={cleanState}
              update={changeClean}
              restart={() => {
                setCleanState({})
                window.location.assign(url(cleanStart))
              }}
            />
          </Suspense>
        )}
        {scene >= decoderStart && scene < cleanStart && (
          <Suspense fallback={<p role="status">디코더 실습을 불러오는 중입니다.</p>}>
            <Decoder
              stage={step}
              state={decoder}
              update={changeDecoder}
              block={block}
              position={position}
              mask={mask}
              heads={heads}
              restart={() => {
                setDecoder({})
                window.location.assign(url(decoderStart))
              }}
            />
          </Suspense>
        )}
        {scene >= blockStart && scene < decoderStart && (
          <Suspense fallback={<p role="status">Transformer 블록을 불러오는 중입니다.</p>}>
            <Block
              stage={step}
              state={block}
              update={changeBlock}
              position={position}
              mask={mask}
              heads={heads}
              restart={() => {
                setBlock({})
                window.location.assign(url(blockStart))
              }}
            />
          </Suspense>
        )}
        {scene >= positionStart && scene < blockStart && (
          <Suspense fallback={<p role="status">위치 정보 실습을 불러오는 중입니다.</p>}>
            <Position
              stage={step}
              state={position}
              update={changePosition}
              mask={mask}
              heads={heads}
              restart={() => {
                setPosition({})
                window.location.assign(url(positionStart))
              }}
            />
          </Suspense>
        )}
        {scene >= headsStart && scene < positionStart && (
          <Suspense fallback={<p role="status">멀티 헤드 실습을 불러오는 중입니다.</p>}>
            <Heads
              stage={step}
              state={heads}
              update={changeHeads}
              mask={mask}
              restart={() => {
                setHeads({})
                window.location.assign(url(headsStart))
              }}
            />
          </Suspense>
        )}
        {scene >= maskStart && scene < headsStart && (
          <Suspense fallback={<p role="status">인과 마스크 실습을 불러오는 중입니다.</p>}>
            <Mask
              stage={step}
              state={mask}
              update={changeMask}
              restart={() => {
                setMask({})
                window.location.assign(url(maskStart))
              }}
            />
          </Suspense>
        )}
        {scene >= attentionStart && scene < maskStart && (
          <Suspense fallback={<p role="status">Self-Attention 실습을 불러오는 중입니다.</p>}>
            <Attention
              stage={step}
              state={attention}
              update={changeAttention}
              log={logState}
              query={query}
              reset={resetLog}
              restart={() => {
                setAttention({})
                window.location.assign(url(attentionStart))
              }}
            />
          </Suspense>
        )}
        {scene >= qkvStart && scene < attentionStart && (
          <Suspense fallback={<p role="status">Q·K·V 실습을 불러오는 중입니다.</p>}>
            <Qkv
              stage={step}
              state={query}
              update={changeQuery}
              log={logState}
              reset={resetLog}
              restart={() => {
                setQuery({})
                window.location.assign(url(qkvStart))
              }}
            />
          </Suspense>
        )}
        {scene >= rnnStart && scene < qkvStart && (
          <Suspense fallback={<p role="status">RNN 실습을 불러오는 중입니다.</p>}>
            <Rnn
              state={logState}
              update={changeLog}
              reset={resetLog}
              previous={language}
              resetPrevious={resetLanguage}
              screen={rnnScreen}
              stage={step}
            />
          </Suspense>
        )}
        {scene >= languageStart && scene < rnnStart && (
          <Suspense fallback={<p role="status">신경망 언어 모델 실습을 불러오는 중입니다.</p>}>
            <Language
              state={language}
              update={changeLanguage}
              reset={resetLanguage}
              training={training}
              resetTraining={resetTraining}
              optimization={optimization}
              resetOptimization={resetOptimization}
              screen={languageScreen}
              stage={step}
            />
          </Suspense>
        )}
        {scene >= optimizerStart && scene < languageStart && (
          <Suspense fallback={<p role="status">최적화 실습을 불러오는 중입니다.</p>}>
            <Optimizer
              previous={training}
              resetPrevious={resetTraining}
              state={optimization}
              update={changeOptimization}
              reset={resetOptimization}
              screen={optimizerScreen}
              stage={step}
            />
          </Suspense>
        )}
        {scene >= backpropStart && scene < optimizerStart && (
          <Suspense fallback={<p role="status">순전파와 역전파 실습을 불러오는 중입니다.</p>}>
            <Backprop
              state={training}
              update={changeTraining}
              reset={resetTraining}
              previous={confidence}
              resetPrevious={resetConfidence}
              screen={backpropScreen}
              stage={step}
              steps={{ resume: back ? backpropFrame : null, remember: rememberBackprop }}
            />
          </Suspense>
        )}
        {scene >= softmaxStart && scene < backpropStart && (
          <Suspense fallback={<p role="status">Softmax 실습을 불러오는 중입니다.</p>}>
            <Softmax
              state={confidence}
              update={changeConfidence}
              reset={resetConfidence}
              version={version}
              resetVersion={resetVersion}
              dispatch={dispatch}
              resetDispatch={resetDispatch}
              screen={softmaxScreen}
              stage={step}
              steps={{ resume: back ? softmaxFrame : null, remember: rememberSoftmax }}
            />
          </Suspense>
        )}
        {scene >= embeddingStart && scene < softmaxStart && (
          <Suspense fallback={<p role="status">임베딩 실습을 불러오는 중입니다.</p>}>
            <Embedding
              state={version}
              update={changeVersion}
              reset={resetVersion}
              previous={dispatch}
              resetPrevious={resetDispatch}
              screen={embeddingScreen}
              stage={step}
              steps={{ resume: back ? embeddingFrame : null, remember: rememberEmbedding }}
            />
          </Suspense>
        )}
        {scene >= mlpStart && scene < embeddingStart && (
          <Suspense fallback={<p role="status">MLP 실습을 불러오는 중입니다.</p>}>
            <Mlp
              night={batch.night}
              state={dispatch}
              update={changeDispatch}
              reset={resetDispatch}
              screen={mlpScreen}
              stage={step}
              steps={{ resume: back ? mlpFrame : null, remember: rememberMlp }}
            />
          </Suspense>
        )}
        {scene >= matrixStart && scene < mlpStart && (
          <Suspense fallback={<p role="status">행렬 실습을 불러오는 중입니다.</p>}>
            <Matrix
              state={batch}
              update={changeBatch}
              reset={resetBatch}
              screen={matrixScreen}
              triage={triage}
              resetTriage={resetTriage}
              stage={step}
              steps={{ resume: back ? matrixFrame : null, remember: rememberMatrix }}
            />
          </Suspense>
        )}
        {scene >= neuronStart && scene < matrixStart && (
          <Suspense fallback={<p role="status">뉴런 실습을 불러오는 중입니다.</p>}>
            <Neuron
              state={triage}
              update={changeTriage}
              reset={resetTriage}
              screen={neuronScreen}
              stage={step}
              steps={{ resume: back ? neuronFrame : null, remember: rememberNeuron }}
            />
          </Suspense>
        )}
        {evaluating && (
          <Suspense fallback={<p role="status">평가 실습을 불러오는 중입니다.</p>}>
            <Evaluation
              state={assessment}
              update={changeAssessment}
              release={release}
              reset={resetAssessment}
              screen={assessmentScreen}
              stage={step}
              steps={{ resume: back ? evalFrame : null, remember: rememberEval }}
            />
          </Suspense>
        )}
        {(sampling || (release.first && (scene === evalStart || showRecords))) && (
          <Suspense fallback={<p role="status">초안 실습을 불러오는 중입니다.</p>}>
            <ReleasePractice
              key={releaseScreen ?? scene}
              state={release}
              update={changeRelease}
              reset={resetRelease}
              recordOnly={!sampling}
              screen={releaseScreen}
              step={step}
              steps={{ resume: back ? sampleFrame : null, remember: rememberSample }}
            />
          </Suspense>
        )}
        {((bigram && !supportStart && (!supportStage || supportStage === 'finish')) ||
          (support.first && (scene === triStart || showRecords))) && (
          <SupportRecord state={support} reset={resetSupport} />
        )}
        {((trigram && !timingStart && (!timingStage || timingStage === 'finish')) || showRecords) && (
          <TimingRecord state={timing} reset={resetTiming} />
        )}
        {scene === chapter.end - 1 && !waitMessage && (
          <Suspense fallback={null}>
            <Story key={chapter.route} route={chapter.route} history={history} ending />
          </Suspense>
        )}
        {!first &&
          (!rnnStage || rnnStage === 'finish') &&
          (!languageStage || languageStage === 'finish') &&
          (!optimizerStage || optimizerStage === 'finish') &&
          (!backpropStage || backpropStage === 'finish') &&
          (!softmaxStage || softmaxStage === 'finish') &&
          (!embeddingStage || embeddingStage === 'finish') &&
          (!mlpStage || mlpStage === 'finish') &&
          (!matrixStage || matrixStage === 'finish') &&
          (!neuronStage || neuronStage === 'finish') &&
          (!assessmentStage || assessmentStage === 'finish') &&
          (!releaseStage || releaseStage === 'finish') &&
          (!timingStage || timingStage === 'finish') &&
          (!supportStage || supportStage === 'finish') &&
          (!phase || phase === 'finish') && (
            <nav aria-label="실습 이동">
              {scene === routes.length - 1 && !waitMessage && (
                <div className="j-finish">
                  <strong>최종 프로젝트를 마쳤습니다.</strong>
                  <p>이 탭에서 다른 실습을 다시 볼 수 있습니다. 새로고침하거나 기록을 지우면 이번 선택이 사라집니다.</p>
                  <a href={url(0)}>기록을 유지하고 프롤로그 보기 →</a>
                </div>
              )}
              {phase === 'finish' ? (
                <a href={url(0)}>← 첫 시도 확인하기</a>
              ) : scene === dayOne ? (
                <a href={url(0)}>← 프롤로그 다시 보기</a>
              ) : (
                <a href={url(scene - 1)}>← {task ? '이전 단계' : '이전 화면'}</a>
              )}
              {supportStart ||
              timingStart ||
              releaseStart ||
              assessmentStart ||
              neuronStartScreen ||
              matrixIntro ||
              mlpIntro ||
              embeddingIntro ||
              softmaxIntro ||
              backpropIntro ||
              optimizerIntro ||
              languageIntro ||
              rnnIntro ? null : waitMessage ? (
                <span className="j-wait" role="status">{waitMessage}</span>
              ) : rnnEnd && !rnnStage && logState.cause !== undefined ? (
                <button className="mission-next" onClick={() => changeLog({ stage: 'retry' })}>
                  장애 로그에 재도전
                </button>
              ) : languageEnd && !languageStage && language.cause !== undefined ? (
                <button className="mission-next" onClick={() => changeLanguage({ stage: 'retry' })}>
                  추천기 선택에 재도전
                </button>
              ) : optimizerEnd && !optimizerStage && optimization.cause !== undefined ? (
                <button className="mission-next" onClick={() => changeOptimization({ stage: 'retry' })}>
                  학습 설정에 재도전
                </button>
              ) : backpropEnd && !backpropStage && training.cause !== undefined ? (
                <button className="mission-next" onClick={() => changeTraining({ stage: 'retry' })}>
                  버전 선택에 재도전
                </button>
              ) : softmaxEnd && !softmaxStage && confidence.cause !== undefined ? (
                <button className="mission-next" onClick={() => changeConfidence({ stage: 'retry' })}>
                  자동 전송에 재도전
                </button>
              ) : embeddingEnd && !embeddingStage && version.cause !== undefined ? (
                <button className="mission-next" onClick={() => changeVersion({ stage: 'retry' })}>
                  변환기 선택에 재도전
                </button>
              ) : mlpEnd && !mlpStage && dispatch.cause !== undefined ? (
                <button className="mission-next" onClick={() => changeDispatch({ stage: 'retry' })}>
                  문의 배정에 재도전
                </button>
              ) : matrixEnd && !matrixStage && batch.cause !== undefined ? (
                <button className="mission-next" onClick={() => changeBatch({ stage: 'retry' })}>
                  실시간 추천에 재도전
                </button>
              ) : neuronEnd && !neuronStage && triage.cause !== undefined ? (
                <button
                  className="mission-next"
                  onClick={() => changeTriage({ stage: 'retry', checked: triage.settings ?? neuronDefaults })}
                >
                  같은 문의에 재도전
                </button>
              ) : evaluationEnd && !assessmentStage && assessment.first ? (
                <button className="mission-next" onClick={() => changeAssessment({ stage: 'retry' })}>
                  같은 메모에 재도전
                </button>
              ) : budget && !releaseStage && release.first ? (
                <button className="mission-next" onClick={() => changeRelease({ stage: 'retry' })}>
                  릴리스 노트에 재도전
                </button>
              ) : unseen && !timingStage && timing.first ? (
                <button
                  className="mission-next"
                  disabled={!timing.triedBackup}
                  onClick={() => changeTiming({ stage: 'retry' })}
                >
                  {timing.triedBackup ? '배포 시점 문의에 재도전' : '백오프 코드를 먼저 적용하세요'}
                </button>
              ) : scene === contextScene && !supportStage && support.first ? (
                <button
                  className="mission-next"
                  disabled={!support.context}
                  onClick={() => changeSupport({ stage: 'retry' })}
                >
                  {support.context ? '접속 문의에 재도전' : '두 입력의 확률을 먼저 예상하세요'}
                </button>
              ) : scene === 1 && (!choice || !mission.applied) ? (
                <span className="j-wait">코드를 적용하고 다음 말을 골라 주세요 ↑</span>
              ) : scene === 2 && !phase && mission.first ? (
                <button
                  className="mission-next"
                  disabled={traceFrame !== 3}
                  onClick={() => update({ phase: 'retry', word: branch ?? choice ?? '우산' })}
                >
                  {traceFrame === 3 ? '같은 질문에 재도전' : '마침표까지 토큰을 이어 보세요'}
                </button>
              ) : (
                next
              )}
            </nav>
          )}
      </main>
    </div>
  )
}
