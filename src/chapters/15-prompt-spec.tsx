import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { PromptSpecLab } from '../labs/applied/PromptSpecLab'
import { PracticeFigure } from '../viz/PracticeFigures'

export function PromptSpecChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="15 · 활용과 검증 ①"
        title="프롬프트를 작업 명세로 만들기"
        lead="'문서를 요약해줘'만으로는 좋은 결과가 잘 나오지 않습니다. 목표·입력·제약·완료 기준·불확실성 처리 다섯 요소로 요청을 분해해 모델이 무엇을 만들어야 하는지 명확히 지정합니다."
      />

      <LabShortcut anchor="prompt-spec-lab" label="다섯 요소 편집 실습으로 바로가기" />

      <LearningObjectives
        items={[
          '다섯 명세 요소를 각각 한 문장 이상 채워 팀 문서 요약 프롬프트를 작성한다.',
          '예시(few-shot)와 지시의 차이를 설명하고, 일반적인 추론에서 예시가 모델을 학습시키지 않는다는 점을 안다.',
          '자료 부족·상충 시 "지어내지 말고 확인 불가"라고 답하도록 명시적으로 지시할 수 있다.',
        ]}
      />

      <ChapterTerms ids={['task-spec', 'few-shot', 'eval-set', 'regression']} />

      <section id="prompt-spec-intro" className="section">
        <h2>왜 명세인가</h2>
        <p>
          같은 문서라도 <b>"요약해줘"</b>와 <b>"결정 사항·담당자·기한을 JSON으로 정리하고 자료에 없으면 확인 불가로 표시해줘"</b>는 완전히 다른 요청입니다.
          모델은 학습된 <Term id="weight">가중치</Term>가 그대로인 상태에서 프롬프트만 바뀐 것을 처리하기 때문에,
          <Term id="inference">추론</Term>에서 결과 품질을 결정하는 가장 큰 변수는 <b>무엇을 얼마나 정확히 알려주느냐</b>입니다.
        </p>
        <p>
          아래 다섯 요소로 요청을 분해해 두면 팀원과 프롬프트를 공유하고, 나중에 어디가 문제였는지 되짚기가 쉬워집니다.
          모델을 다시 학습시키는 것이 아니라 매 요청에 필요한 정보를 명확히 넣어주는 것이 이 장의 목적입니다.
        </p>
        <p>
          명세는 보통 두 자리에 나눠 넣습니다. 매 요청에 똑같이 적용할 규칙(역할·형식·금지 사항·불확실성 처리)은
          <Term id="system-prompt">시스템 프롬프트</Term>에, 이번 요청의 자료와 질문은 사용자 메시지에 둡니다.
          <ChapterRef id="tokenizer" />에서 본 <Term id="chat-template">채팅 템플릿</Term>이 이 둘을 역할 표시 토큰(특수 토큰)으로 구분해 한 줄의 토큰으로 이어 붙입니다.
          모델 입장에서는 둘 다 컨텍스트 안의 토큰이므로, 시스템 프롬프트에 적었다고 해서 반드시 지켜지는 것은 아닙니다.
        </p>
        <div className="callout">
          <b>다섯 요소.</b>
          <ol style={{ margin: '6px 0 0', paddingLeft: 20, lineHeight: 1.75 }}>
            <li><b>목표</b> — 산출물의 형태와 대상 독자.</li>
            <li><b>입력·근거</b> — 참고할 자료와 그 밖의 지식 사용 여부.</li>
            <li><b>제약</b> — 형식·톤·금지사항.</li>
            <li><b>완료 기준</b> — 무엇이 있어야 완료인가.</li>
            <li><b>불확실성 처리</b> — 자료 부족·상충 시 어떻게 답할 것인가.</li>
          </ol>
        </div>
        <PracticeFigure id="prompt-spec" />
        <div className="callout">
          <b>프롬프트로 풀 문제인가.</b> 모델의 행동을 바꾸는 길은 세 가지입니다. 이 장의 <b>프롬프트</b>(가중치는 그대로, 요청에 정보를 넣음),
          <ChapterRef id="context-design" />에서 다루는 <Term id="rag">검색으로 자료 넣기</Term>(가중치는 그대로, 필요한 문서를 찾아 넣음),
          그리고 <Term id="fine-tuning">파인튜닝</Term>(가중치를 바꿈)입니다. 앞의 둘이 빠르고 되돌리기 쉬워서 먼저 시도하고,
          평가로 한계가 확인될 때 파인튜닝을 검토합니다. 이 단계(활용과 검증)는 앞의 둘을 다루고, 셋 중 무엇을 고를지는 <ChapterRef id="model-adaptation" />에서 다룹니다.
        </div>
      </section>

      <section id="prompt-spec-lab" className="section">
        <h2>실습 · 다섯 요소를 편집하고 A/B를 비교하기</h2>
        <p>
          두 개의 사전 정의된 <b>기준안</b>이 제공됩니다. A는 목표와 형식만 있는 최소 프롬프트, B는 다섯 요소를 채우고
          few-shot 예시를 3개 넣은 공들인 프롬프트입니다. 다음 장(<ChapterRef id="prompt-evaluation" />)에서 이 두 기준안을 12개 사례에 적용한 결과를 비교합니다.
        </p>
        <p>
          이 실습에서 확인할 것: <b>다섯 요소를 채운다고 결과가 자동으로 좋아지지는 않는다.</b>
          B는 정상 사례에서는 개선되지만, 자료에 없는 정보를 지어내는(<Term id="hallucination">환각</Term>) <Term id="regression">회귀</Term> 사례가 함께 생깁니다.
          <Term id="task-spec">작업 명세</Term>는 좋은 프롬프트를 만드는 <b>습관의 틀</b>이지 성공 공식이 아닙니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 담당자가 자료에 적혀 있지 않은 회의록을 요약시키면, A(최소)와 B(다섯 요소 + "담당자를 반드시 명시") 중
          어느 쪽이 더 안전하게 답할까요? 아래 실패 사례와 다음 장의 평가 결과에서 확인합니다.
        </div>
        <PromptSpecLab />
      </section>

      <section id="prompt-spec-limits" className="section">
        <h2>실패 사례와 한계</h2>
        <div className="callout warn">
          <b>흔한 오해.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
            <li>
              <b>"예시를 넣으면 모델이 학습된다"</b> — 일반적인 추론에서 <Term id="weight">가중치</Term>는 바뀌지 않습니다.
              <Term id="few-shot">few-shot 예시</Term>는 컨텍스트에 참고 자료로 남을 뿐이고, 대화가 끝나면 사라집니다.
            </li>
            <li>
              <b>"낮은 temperature = 사실만 말함"</b> — <Term id="temperature">temperature</Term>는 확률 분포의 뾰족함을 조절할 뿐,
              사실성 자체를 보장하지 않습니다. 낮은 값은 <b>같은 오답을 확신 있게 반복</b>할 수도 있습니다.
            </li>
            <li>
              <b>"특정 문구·역할 선언이 성공 공식"</b> — "당신은 최고의 전문가입니다"류 문구가 결과를 마법처럼 바꾸지는 않습니다.
              평가 세트로 실제 사례에서의 변화를 측정해야 합니다.
            </li>
            <li>
              <b>"완료 기준을 조이면 항상 좋아진다"</b> — B의 "담당자를 반드시 명시" 제약은 정답 사례를 개선하지만,
              담당자가 자료에 없는 사례에서는 <b>모델이 이름을 지어내게</b> 만듭니다. 회귀입니다.
            </li>
          </ul>
        </div>
        <p>
          자유 편집 프롬프트가 어떻게 작동할지는 이 화면의 <b>명세 체크리스트</b>로 볼 수 없습니다.
          체크리스트는 "다섯 요소가 채워졌는가"만 판단합니다. 실제 결과는 다음 장의 <Term id="eval-set">평가 세트</Term>로 확인합니다.
        </p>
      </section>

      <Quiz
        chapterId="prompt-spec"
        questions={[
          {
            q: '프롬프트에 few-shot 예시를 3개 넣었습니다. 일반적인 추론 중에 일어나는 일은?',
            options: [
              '모델의 가중치가 예시를 반영해 조금씩 업데이트된다',
              '가중치는 그대로이고, 예시가 컨텍스트에 들어가 다음 토큰 확률에 영향을 준다',
              '예시가 서버에 저장되어 다음 대화에서도 자동으로 참고된다',
              '예시는 출력 형식만 알려 줄 뿐, 내용은 다음 토큰 확률에 영향을 주지 않는다',
            ],
            answer: 1,
            explain:
              '학습(training)이 아니라 추론(inference)입니다. 가중치는 고정이고 예시는 컨텍스트로 참고될 뿐이며, 대화가 끝나면 사라집니다.',
            review: { label: '다섯 요소 실습', href: 'prompt-spec-lab' },
          },
          {
            q: '스탠드업 회의록에서 "다음 주 백엔드 마이그레이션 담당자"를 요약하라고 요청했습니다. 자료에는 그런 담당자 지정이 없다면 좋은 응답은?',
            options: [
              '회의록에서 가장 관련 있어 보이는 팀원을 담당자로 적는다',
              '자료에서는 담당자를 확인할 수 없다고 답한다',
              '임시로 한 명을 적고, 나중에 수정할 수 있다고 덧붙인다',
              '이전 스프린트의 담당자가 이어서 맡는다고 보고 적는다',
            ],
            answer: 1,
            explain:
              '불확실성 처리 요소가 이런 경우를 대비해 존재합니다. 자료에 없는 정보를 지어내면 실패로 판단합니다. 명세에 "확인 불가로 표시"라고 명시하는 습관이 회귀를 막습니다.',
            review: { label: '실패 사례와 한계', href: 'prompt-spec-limits' },
          },
          {
            q: '"temperature를 0으로 낮추면 사실성이 보장된다"는 주장은?',
            options: [
              '맞다 · 확률이 가장 높은 토큰만 고르므로 사실에서 벗어나지 않는다',
              '틀리다 · 분포를 뾰족하게 할 뿐이라, 확률이 가장 높은 답이 틀리면 그 답을 반복한다',
              '맞다 · 무작위성이 사라지면 지어낼 여지도 함께 사라진다',
              '틀리다 · 0에서는 고를 후보가 없어져 응답이 생성되지 않는다',
            ],
            answer: 1,
            explain:
              'temperature는 샘플링 확률의 뾰족함을 정할 뿐 사실성을 보장하지 않습니다. 오답이 최고 확률이라면 낮은 temperature는 그 오답을 더 확신 있게 반복합니다.',
            review: { label: '실패 사례와 한계', href: 'prompt-spec-limits' },
          },
        ]}
      />
    </>
  )
}
