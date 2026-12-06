import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { EvaluationLab } from '../labs/applied/EvaluationLab'
import { PracticeFigure } from '../viz/PracticeFigures'

export function PromptEvaluationChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="16 · 활용과 검증 ②"
        title="프롬프트를 평가하고 개선하기"
        lead="'한 번 좋아 보였다'로 개선을 판단하지 않기. 정상·경계·오답 유도·형식 사례를 한 세트로 만들어 놓고, 프롬프트를 바꿀 때마다 이 세트로 A/B를 비교합니다."
      />

      <LabShortcut anchor="prompt-eval-lab" label="A/B 평가 실습으로 바로가기" />

      <LearningObjectives
        items={[
          '개발 세트와 검증(holdout) 세트를 구분해 사용하는 이유를 설명한다.',
          '통과율이 오른다고 개선이라 결론짓지 않고, 사례별 회귀를 찾아낸다.',
          '형식 준수(JSON 파싱·필드 존재)와 내용 정답 기준을 분리해 평가한다.',
        ]}
      />

      <ChapterTerms ids={['eval-set', 'regression', 'overfitting', 'hallucination']} />

      <section id="prompt-eval-intro" className="section">
        <h2>왜 평가 세트인가</h2>
        <p>
          프롬프트 하나를 바꾸고 새로 응답을 몇 번 시켜본 뒤 "좋아 보인다"로 판단하면,
          자료가 없는 사례에서는 담당자를 지어내고 상충 문서에서는 폐기된 정책을 그대로 옮기는 문제가 눈에 띄지 않을 수 있습니다.
          <Term id="eval-set">평가 세트</Term>는 이런 실패를 <b>고정된 조건에서 반복적으로 노출</b>시키기 위한 사례 모음입니다.
        </p>
        <p>
          이 실습은 12개 사례를 개발 세트 8건 + 검증(holdout) 세트 4건으로 분리해 놓았습니다.
          A(최소 프롬프트)와 B(다섯 요소를 모두 채운 공들인 프롬프트)의 사전 작성 출력을 같은 사례에서 나란히 채점합니다.
          자유롭게 편집한 프롬프트의 성능을 측정하지는 않습니다 — 그건 서버 없이는 안전하게 재현할 수 없습니다.
        </p>
        <div className="callout">
          <b>사례 12건 구성.</b> 정상 4 · 답 없음 2 · 잘못된 전제 2 · 상충 문서 2 · 출력 형식 2.
          이렇게 다양한 실패 축을 함께 두어야, "정상 통과율이 올랐지만 답 없는 사례에서는 회귀"라는 상황을 놓치지 않습니다.
        </div>
        <PracticeFigure id="eval-set" />
        <p>
          한 가지 더. 같은 프롬프트라도 <Term id="sampling">샘플링</Term> 때문에 실행할 때마다 출력이 달라질 수 있습니다(<ChapterRef id="sampling" />).
          그래서 실제 평가에서는 사례마다 여러 번 실행해 통과 비율을 보거나, 설정을 고정해 놓고 비교합니다.
          이 실습은 사례마다 사전 작성 출력 하나만 채점하므로 이 흔들림은 재생하지 않습니다.
        </p>
      </section>

      <section id="prompt-eval-lab" className="section">
        <h2>실습 · 개발 세트에서 A와 B를 비교</h2>
        <p>
          아래 실습에서 각 사례의 A/B 출력은 <b>사전 작성 예시</b>입니다. 사례별 통과 여부는 미리 정해 둔
          정답 기준으로 채점되고, 형식 사례의 JSON 구조는 브라우저에서 실제 코드로 검사합니다.
          이 두 출처는 "사전 작성 예시" / "실제 계산" 뱃지로 구분해 표시합니다.
        </p>
        <p>
          <b>확인할 것.</b> B는 다섯 요소를 다 채우고 "담당자를 반드시 명시"를 강제해서 정상 사례에서는 개선됩니다.
          하지만 답 없는 사례에서는 사람 이름을 지어내고, 상충 사례에서는 폐기된 문서까지 결과에 담습니다 —
          이것이 바로 <Term id="regression">회귀</Term>입니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> B는 A보다 요소를 더 많이 채웠습니다. 개발 세트 8건의 내용 통과 수는 A와 B 중 어느 쪽이 높을까요?
          그리고 검증 세트 4건에서도 같은 순서일까요? 두 세트를 차례로 실행해 확인하세요.
        </div>
        <EvaluationLab />
      </section>

      <section id="prompt-eval-limits" className="section">
        <h2>실패 사례와 한계</h2>
        <div className="callout warn">
          <b>흔한 오해.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
            <li>
              <b>"형식 통과 = 정답"</b> — JSON 필드가 다 있어도 값이 자료에 없는 내용일 수 있습니다.
              형식 준수와 내용 정답 기준을 분리해서 봐야 합니다.
            </li>
            <li>
              <b>"작은 평가 세트로 충분"</b> — 12건은 학습 예시이지 프로덕션 수준의 커버리지가 아닙니다.
              실제로는 수백~수천 사례가 필요하고, 그중에도 계속 새 실패 유형이 발견됩니다.
            </li>
            <li>
              <b>"검증 세트도 반복해서 봐도 된다"</b> — 검증(holdout)을 여러 번 보고 프롬프트를 조정하면
              그 세트에 <b><Term id="overfitting">과적합</Term></b>됩니다. 검증 세트는 최종 확인 한 번용으로 남겨 두고, 새 판단이 필요하면 새 독립 세트를 만듭니다.
            </li>
            <li>
              <b>"통과 수가 많은 쪽이 더 나은 프롬프트다"</b> — 검증 세트 4건만 보면 B(3/4)가 A(2/4)보다 높습니다.
              하지만 B는 그 4건 안에서도 답 없는 사례에서 담당자를 지어내고, 개발 세트 8건에서는 A 6/8 · B 4/8로 순위가 반대입니다.
              사례가 적으면 한 건 차이로 순위가 뒤집힙니다. 합계 대신 <b>어떤 유형에서 실패했는지</b>와 회귀 사례를 봅니다.
            </li>
          </ul>
        </div>
        <p>
          평가 세트는 프롬프트를 바꿀 때마다 다시 돌리는 기준선입니다. 다음 장(<ChapterRef id="context-design" />)에서는 프롬프트에 넣을 자료를 고르는 일을 다룹니다.
          답 없는 사례에서 지어내는 문제(<Term id="hallucination">환각</Term>)는 자료 선택과 근거 연결로도 줄일 수 있습니다.
        </p>
      </section>

      <Quiz
        chapterId="prompt-evaluation"
        questions={[
          {
            q: '"B가 A보다 개발 세트에서 형식 통과율이 높다"고 관찰했습니다. 이것만으로 B가 A보다 낫다고 결론지어도 될까요?',
            options: [
              '된다 · 형식이 지켜졌다면 내용도 명세를 따랐다고 볼 수 있다',
              '안 된다 · 형식과 내용은 별개라, 사례 유형별 내용 통과를 따로 봐야 한다',
              '된다 · 검증 세트에서도 형식 통과율이 높은지만 확인하면 충분하다',
              '안 된다 · 형식 통과율은 프롬프트 품질과 무관해 볼 필요가 없다',
            ],
            answer: 1,
            explain:
              '형식 통과는 필드 구조가 맞다는 뜻일 뿐, 값이 자료에서 나온 것인지·상충 없이 정확한지는 별도 지표로 봅니다.',
            review: { label: '실패 사례와 한계', href: 'prompt-eval-limits' },
          },
          {
            q: '개발 세트 8건에서 새 프롬프트를 조정하다가 홀드아웃(검증) 세트로 최종 확인했습니다. 그 뒤 다시 프롬프트를 바꾸고 같은 홀드아웃으로 재확인하는 것은?',
            options: [
              '괜찮다 · 세트 내용이 그대로이므로 비교 조건이 공정하다',
              '위험하다 · 이미 본 세트에 맞춰 고치게 되어 그 세트에 과적합될 수 있다',
              '괜찮다 · 개발 세트와 달리 검증 세트는 몇 번이든 다시 쓸 수 있다',
              '위험하다 · 같은 사례를 두 번 입력하면 모델이 그 답을 기억하기 때문이다',
            ],
            answer: 1,
            explain:
              '홀드아웃은 한 번의 최종 확인용입니다. 반복 사용은 그 세트에 대한 과적합을 만들고, 다음 판단을 위해서는 새 독립 세트가 필요합니다.',
            review: { label: '실패 사례와 한계 · 검증 세트 재사용', href: 'prompt-eval-limits' },
          },
          {
            q: '이번 실습에서 B는 A가 놓친 사례를 새로 통과하지만, A가 통과하던 답 없는 사례에서는 담당자를 지어냅니다. 뒤쪽 현상을 뭐라고 부르나요?',
            options: [
              '개선 (improvement) — 더 많은 명세 요소를 채운 결과',
              '회귀 (regression) — 통과하던 사례가 새 프롬프트에서 실패',
              '과적합 (overfitting) — 검증 세트를 반복해서 본 결과',
              '분포 이동 (distribution shift) — 사례 유형이 달라진 결과',
            ],
            answer: 1,
            explain:
              '전체 통과 수가 오르든 내리든, 이전에 통과하던 사례가 새 프롬프트에서 실패하면 회귀입니다. 이 실습의 개발 세트에서 B는 형식 사례와 정상 사례 1건을 새로 통과하지만, 답 없는 사례·잘못된 전제·상충 사례에서 회귀해 합계는 A 6/8 · B 4/8입니다. 사례별 표를 봐야 보입니다.',
            review: { label: 'A/B 매트릭스', href: 'prompt-eval-lab' },
          },
        ]}
      />
    </>
  )
}
