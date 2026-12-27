import { GuideDrawer } from './GuideDrawer'
import { useState } from 'react'
import { routes } from './routes'
import type { Start } from './Prologue'

type Topic = (typeof routes)[number]
type Guide = { title: string; intro: string; example: string; takeaway: string }

const guides: Record<Topic, Guide> = {
  sampling: {
    title: '확률이 낮아도 뽑힐 수 있는 이유',
    intro:
      '추천 기능은 1위 후보를 보여줍니다. 초안 생성은 분포를 따라 단어를 뽑습니다. 같은 단어가 여러 칸에 있으면 그만큼 뽑힐 기회가 늘어납니다.',
    example: '0 이상 0.25 미만 → 사과를\n0.25 이상 1 미만 → 바나나를',
    takeaway:
      '균등 난수란 같은 길이의 구간들이 같은 확률로 선택되는 수입니다. 25%는 네 번마다 반드시 한 번 나온다는 보장이 아닙니다.',
  },
  'sampling-code': {
    title: '다음 토큰을 새 입력에 붙이는 이유',
    intro:
      '자기회귀 생성은 앞에서 생성한 토큰을 다음 예측의 입력으로 사용합니다. 이번 모델은 그중 마지막 두 토큰만 참조합니다.',
    example: '오늘 나는 → 사과를\n나는 사과를 → 먹는다',
    takeaway:
      '이 코드는 두 번만 반복합니다. 학습에 없는 문맥이 들어올 수 있는 제품이라면 빈 목록에서 뽑기 전에 백오프나 종료 조건을 추가해야 합니다.',
  },
  'sampling-compare': {
    title: '가장 높은 확률과 샘플링',
    intro:
      'Greedy는 매번 가장 확률이 높은 토큰 하나를 고릅니다. 공동 1위가 여러 개면 이번 생성 예시에서는 파일 순서를 사용합니다. 고객이 직접 고르는 기존 자동 완성은 공동 1위를 모두 표시합니다.',
    example: '오늘 나는 → 바나나를 75%\n나는 바나나를 → 산다, 먹는다, 나눈다 각 1/3',
    takeaway:
      '샘플링은 더 다양한 경로를 탐색할 수 있지만 같은 경로가 반복될 수도 있습니다. 이 실습의 네 예시는 난수를 미리 정한 기록입니다.',
  },
  'sampling-budget': {
    title: '한 문장과 전체 작업의 토큰 수',
    intro:
      '이 실습에서는 요청마다 같은 두 토큰을 다시 입력하고 새 토큰 두 개를 출력합니다. 생성 중 문맥을 다시 살피는 것은 별도의 API 요청으로 세지 않습니다.',
    example: '한 번 → 입력 2 + 출력 2\n두 번 → 입력 4 + 출력 4',
    takeaway:
      '출력 예산이 4토큰이면 이 예시의 요청은 최대 두 번입니다. 중복을 나중에 제거해도 이미 생성한 토큰은 사용량에 포함됩니다.',
  },
  start: {
    title: 'AI는 답변을 어떻게 만들까요?',
    intro:
      '언어 모델은 질문과 지금까지 쓴 답변을 읽고 다음에 올 글 조각의 확률을 계산합니다. 이 조각 하나를 토큰이라고 합니다.',
    example: '비가 많이 온다면 → 우산 → 을 → 꼭 → 챙기세요.',
    takeaway:
      '한 조각을 붙일 때마다 입력이 길어집니다. 모델은 이 입력에서 다음 조각을 다시 예측합니다. 이 과정을 반복하면 한 문장이 완성됩니다.',
  },
  report: {
    title: '다음 말을 고르는 단서, 문맥',
    intro:
      '‘출근할 때 뭘 챙겨야 할까?’라는 질문에 ‘비가 많이 온다’는 말이 더해지면 우산을 떠올리기 쉽습니다. 이렇게 예측에 쓰이는 주변 정보를 문맥이라고 합니다.',
    example: '비가 많이 온다면 → 우산, 방수, 여벌\n햇볕이 강하다면 → 모자, 양산, 선크림',
    takeaway:
      '자연스러운 답은 여러 개일 수 있습니다. 지금은 확률을 보기 전에 내가 어떤 단서를 보고 다음 말을 골랐는지 생각해 보세요.',
  },
  trace: {
    title: '방금 고른 토큰도 입력이 됩니다',
    intro:
      '모델은 후보 토큰마다 점수를 매기고 확률로 바꿉니다. 확률에 따라 토큰 하나를 뽑는 방법을 샘플링이라고 합니다.',
    example: '우산 → 을　82%\n방수 → 신발　61%\n여벌 → 양말　58%',
    takeaway:
      '이 실습에서는 첫 토큰을 직접 선택하고 이후에는 가장 높은 확률의 후보를 붙입니다. 표시한 확률은 원리를 보여주기 위한 예시입니다.',
  },
  'day-one': {
    title: '자동 완성은 어떻게 동작할까요?',
    intro:
      '메모장의 자동 완성에는 두 가지 결정이 필요합니다. 모델은 다음 단어의 확률을 계산하고, 앱은 어느 후보를 추천할지 정합니다.',
    example: '학습 문장 → 단어 쌍의 횟수 → 다음 단어의 확률 → 메모장 추천',
    takeaway:
      '이 실습에서 앱은 가장 확률이 높은 후보를 추천합니다. 공동 1위라면 모두 보여줍니다. 단어를 고르면 마지막 토큰을 기준으로 다시 예측합니다. 이 기준을 바꾸면 같은 모델로도 다른 화면을 만들 수 있습니다.',
  },
  predict: {
    title: '어떤 단어를 세어야 할까요?',
    intro:
      '‘나는’ 다음에 나올 단어를 알고 싶다면, ‘나는’이 나온 위치에서 바로 뒤에 붙은 토큰만 모읍니다. 이렇게 앞뒤로 붙은 토큰 두 개를 바이그램(Bigram)이라고 합니다.',
    example: '나는 사과를 먹는다\n① 나는 → 사과를　✓\n② 사과를 → 먹는다',
    takeaway:
      '두 번째 쌍의 앞 토큰은 ‘사과를’입니다. 따라서 ‘나는’ 뒤의 후보를 셀 때는 첫 번째 쌍만 한 번 셉니다. 나머지 문장에도 같은 규칙을 적용해 보세요.',
  },
  bigram: {
    title: '횟수를 확률로 바꾸는 방법',
    intro:
      '‘나는’이 바로 앞에 있다는 조건에서 다음 토큰이 ‘사과를’일 확률을 구합니다. 이런 값을 조건부 확률이라고 합니다.',
    example: '‘나는’ 다음에 ‘사과를’이 나온 횟수\n÷ ‘나는’ 뒤에 토큰이 나온 전체 횟수\n= 3 ÷ 4 = 75%',
    takeaway:
      '분모는 파일의 줄 수가 아니라 해당 조건에 맞는 쌍의 수입니다. 이 예시에서는 각 줄에 ‘나는’으로 시작하는 쌍이 하나씩 있어 총 네 쌍입니다.',
  },
  compare: {
    title: '같은 코드인데 왜 추천이 바뀔까요?',
    intro:
      '‘사과를’이 나온 횟수는 그대로입니다. ‘바나나를’이 두 번 더 나오면서 전체에서 ‘사과를’이 차지하는 비율이 줄었습니다.',
    example: '원본　3 ÷ 4 = 75%　단독 1위\n추가　3 ÷ 6 = 50%　공동 1위',
    takeaway:
      '50%는 이 데이터에서 관찰한 비율입니다. 모델이 틀렸다는 뜻은 아닙니다. 두 후보 모두 최고 확률이므로 앱이 두 단어를 함께 추천합니다.',
  },
  context: {
    title: '왜 어제와 오늘을 구분하지 못할까요?',
    intro:
      '이 실습에서는 공백으로 나눈 말 한 덩어리가 토큰 하나입니다. 이번 Bigram 모델은 다음 토큰을 예측할 때 바로 앞 토큰 하나만 참고합니다. 두 입력 모두 마지막 토큰이 ‘나는’이라 같은 확률표를 사용합니다.',
    example: '',
    takeaway:
      '이 제약은 이번 Bigram 모델에 해당합니다. 앞의 두 토큰을 보는 Trigram은 ‘어제 나는’과 ‘오늘 나는’을 구별할 수 있습니다. 서로 다른 예측을 하려면 그 차이를 배울 데이터도 필요합니다.',
  },
  trigram: {
    title: '두 토큰을 보는데 왜 Trigram일까요?',
    intro:
      '이름의 숫자는 예측에 쓰는 토큰과 예측 대상까지 합한 개수입니다. 두 토큰을 단서로 세 번째 토큰을 예측하면 Trigram입니다.',
    example: 'Bigram　나는 → 사과를\nTrigram　어제 + 나는 → 사과를',
    takeaway:
      '문맥을 하나 늘리면 시간 표현에 따라 다른 표를 조회할 수 있습니다. 시간을 이해한다기보다 학습에서 관찰한 조합을 구별하는 것입니다.',
  },
  'trigram-code': {
    title: '세 토큰을 어떻게 묶을까요?',
    intro:
      '문장에 세 칸짜리 창을 올리고 한 칸씩 옮깁니다. 이 실습에서는 두 번째 토큰이 ‘나는’인 창만 남깁니다.',
    example: '어제 나는 사과를 먹었다\n① 어제 · 나는 · 사과를 → 집계\n② 나는 · 사과를 · 먹었다 → 제외',
    takeaway:
      '앞의 두 토큰을 묶어 하나의 키로 쓰고 세 번째 토큰을 셉니다. 파일의 다음 줄은 새 문장이므로 이전 줄과 이어서 세지 않습니다.',
  },
  'trigram-compare': {
    title: '같은 자료에서 왜 다른 추천이 나올까요?',
    intro:
      '확률의 분모는 조건을 만족한 횟수입니다. ‘나는’이 조건이면 여덟 건이지만 ‘오늘 나는’이 조건이면 네 건입니다.',
    example: '바나나를 선택할 확률\n나는 → 3/8 = 37.5%\n오늘 나는 → 3/4 = 75%',
    takeaway:
      '모델 간 비교에서는 같은 학습 자료와 같은 최고 확률 추천 규칙을 유지했습니다. 단어를 추가하면 Trigram도 최근 두 토큰만 봅니다. ‘오늘 나는 바나나를’에서는 ‘나는 바나나를’이 새 문맥입니다. 이 여덟 문장에 잘 맞는다는 사실만으로 새 문장에서도 더 정확하다고 결론 내릴 수 없습니다.',
  },
  unseen: {
    title: '처음 보는 조합과 데이터 희소성',
    intro:
      '문맥을 길게 잡으면 가능한 조합이 빠르게 늘어납니다. 데이터가 적을 때는 각 조합의 예시가 부족하거나 아예 없을 수 있습니다. 이를 희소성이라고 합니다.',
    example: '내일 나는 → 관측 0건 → 0 ÷ 0은 정의할 수 없음\n나는 → 관측 8건 → 사과를 5 ÷ 8 = 62.5%',
    takeaway:
      '이 실습의 단순 백오프는 해당 두 토큰의 예시가 없을 때만 짧은 문맥으로 대체합니다. 예시가 있고 여러 후보가 공동 1위라면 그 후보를 모두 추천합니다.',
  },
}

function WindowExample({ extra }: { extra: boolean }) {
  const [two, setTwo] = useState(false)
  return (
    <section className="j-window">
      <h3>모델이 참고하는 범위</h3>
      <div className="j-choices">
        <button aria-pressed={!two} onClick={() => setTwo(false)}>
          한 토큰 · 현재 모델
        </button>
        <button aria-pressed={two} onClick={() => setTwo(true)}>
          두 토큰 · 비교
        </button>
      </div>
      <div aria-live="polite">
        {['어제', '오늘'].map((day) => (
          <div className="j-token-row" key={day}>
            <span className={two ? '' : 'j-ignored'}>{day}</span>
            <span>나는</span> → <b>?</b>
          </div>
        ))}
        <p>
          {two
            ? '두 입력을 따로 셀 수 있습니다. 현재 학습 문장에는 ‘어제’와 ‘오늘’이 없어 이 두 조합의 확률은 계산할 수 없습니다.'
            : '두 경우 모두 ‘나는’만 참고합니다. ' +
              (extra
                ? '6줄 기준으로 사과를 50%, 바나나를 50%입니다.'
                : '4줄 기준으로 사과를 75%, 바나나를 25%입니다.')}
        </p>
      </div>
    </section>
  )
}

type Props = { scene: number; extra: boolean; word: Start | null }
export function Principles({ scene, extra, word }: Props) {
  const topic = routes[scene]
  const guide = guides[topic]
  const tokens =
    topic === 'start' || topic === 'report' || topic === 'trace'
      ? ['우산', '을']
      : ['나는', '사과를', '먹는다']
  return (
    <GuideDrawer scene={scene} label="원리 참고서" title={guide.title}>
      <p>{guide.intro}</p>
      {topic === 'context' ? (
        <WindowExample extra={extra} />
      ) : (
        <div className="j-output">{guide.example}</div>
      )}
      {topic === 'trace' && word && <strong>선택한 경로 · {word}</strong>}
      {topic === 'compare' && <strong>현재 데이터 · {extra ? '6줄' : '4줄'}</strong>}
      <section>
        <h3>토큰이란?</h3>
        <p>
          모델이 글을 읽고 생성할 때 쓰는 기본 단위입니다. 토크나이저가 글을 조각으로 나누고 각 조각을 숫자
          ID로 바꿉니다.
        </p>
        <div className="j-token-row">
          {tokens.map((token) => (
            <span key={token}>{token}</span>
          ))}
          <small>{tokens.length}개 토큰</small>
        </div>
        <p>
          {tokens.length === 3
            ? '이 실습에서 ‘나는 사과를 먹는다’는 공백을 기준으로 나눈 세 토큰입니다. 실제 모델에서는 ‘사과를’이 ‘사과’와 ‘를’로 나뉠 수도 있습니다.'
            : '‘우산을’을 ‘우산’과 ‘을’로 나눈 예시입니다. 토큰 하나가 단어 전체일 수도, 단어의 일부나 문장 부호일 수도 있습니다.'}
        </p>
      </section>
      <h3>{topic === 'context' ? '더 긴 문맥을 보려면?' : '이 단계에서 기억할 점'}</h3>
      <p>{guide.takeaway}</p>
      {topic === 'context' && (
        <p>
          Transformer 기반 언어 모델은 문맥 길이 안에서 어텐션을 통해 더 앞에 나온 토큰도 참고할 수
          있습니다.
        </p>
      )}
    </GuideDrawer>
  )
}
