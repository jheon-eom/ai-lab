import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { EvaluationLab } from '../labs/applied/EvaluationLab'

export function PromptEvaluationChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="16 · 활용과 검증 ②"
        title="프롬프트를 평가하고 개선하기"
        lead="'한 번 좋아 보였다'로 개선을 판단하지 않기. 정상·경계·오답 유도·형식 사례를 한 세트로 만들어 놓고, 프롬프트를 바꿀 때마다 이 세트로 A/B를 비교합니다."
      />

      <LearningObjectives
        items={[
          '개발 세트와 검증(holdout) 세트를 구분해 사용하는 이유를 설명한다.',
          '통과율이 오른다고 개선이라 결론짓지 않고, 사례별 회귀를 찾아낸다.',
          '형식 준수(JSON 파싱·필드 존재)와 내용 정답 기준을 분리해 평가한다.',
        ]}
      />

      <ChapterTerms ids={['eval-set', 'regression', 'task-spec', 'few-shot']} />

      <LabShortcut anchor="prompt-eval-lab" label="A/B 평가 실습으로 바로가기" />

      <section id="prompt-eval-intro" className="section">
        <h3>왜 평가 세트인가</h3>
        <p>
          프롬프트 하나를 바꾸고 새로 응답을 몇 번 시켜본 뒤 "좋아 보인다"로 판단하면,
          자료가 없는 사례에서는 담당자를 지어내고 상충 문서에서는 폐기된 정책을 그대로 옮기는 문제가 눈에 띄지 않을 수 있습니다.
          <Term id="eval-set">평가 세트</Term>는 이런 실패를 <b>고정된 조건에서 반복적으로 노출</b>시키기 위한 사례 모음입니다.
        </p>
        <p>
          이 실습은 12개 사례를 개발 세트 8건 + 검증(holdout) 세트 4건으로 분리해 놓았습니다.
          A(최소 프롬프트)와 B(과장된 프롬프트)의 사전 작성 출력을 같은 사례에서 나란히 채점합니다.
          자유롭게 편집한 프롬프트의 성능을 측정하지는 않습니다 — 그건 서버 없이는 안전하게 재현할 수 없습니다.
        </p>
        <div className="callout">
          <b>사례 12건 구성.</b> 정상 4 · 답 없음 2 · 잘못된 전제 2 · 상충 문서 2 · 출력 형식 2.
          이렇게 다양한 실패 축을 함께 두어야, "정상 통과율이 올랐지만 답 없는 사례에서는 회귀"라는 상황을 놓치지 않습니다.
        </div>
      </section>

      <section id="prompt-eval-lab" className="section">
        <h3>실습 · 개발 세트에서 A와 B를 비교</h3>
        <p>
          아래 실습에서 각 사례의 A/B 출력은 <b>사전 작성 예시</b>입니다. 사례별 통과 여부는 명세 저자가 미리 지정한
          정답 기준으로 채점되고, 형식 사례의 JSON 구조는 브라우저에서 실제 코드로 검사합니다.
          이 두 출처는 "사전 작성 예시" / "실제 계산" 뱃지로 구분해 표시합니다.
        </p>
        <p>
          <b>확인할 것.</b> B는 5요소를 다 채우고 "담당자를 반드시 명시"를 강제해서 정상 사례에서는 개선됩니다.
          하지만 답 없는 사례에서는 사람 이름을 지어내고, 상충 사례에서는 폐기된 문서까지 결과에 담습니다 —
          이것이 바로 <Term id="regression">회귀</Term>입니다.
        </p>
        <EvaluationLab />
      </section>

      <section id="prompt-eval-limits" className="section">
        <h3>실패 사례와 한계</h3>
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
              그 세트에 <b>과적합</b>됩니다. 검증 세트는 최종 확인 한 번용으로 남겨 두고, 새 판단이 필요하면 새 독립 세트를 만듭니다.
            </li>
            <li>
              <b>"통과율이 오르면 항상 개선"</b> — 이번 실습에서 B의 dev 통과율은 A보다 낮은데, 이는 B가 자료에 없는
              담당자를 지어내는 사례 때문입니다. 통과율만 보면 놓칩니다.
            </li>
          </ul>
        </div>
      </section>

      <Quiz
        chapterId="prompt-evaluation"
        questions={[
          {
            q: '"B가 A보다 dev 세트에서 형식 통과율이 높다"고 관찰했습니다. 이것만으로 B가 A보다 낫다고 결론지어도 될까요?',
            options: [
              '된다 · 형식이 지켜지면 정답이다',
              '안 된다 · 형식 준수와 내용 정답 기준은 별개다. 답 없는 사례·상충 사례의 내용 통과율을 따로 봐야 한다',
              '된다 · 검증(holdout) 세트로 다시 확인하지 않아도 된다',
              '안 된다 · 형식은 판단에 무관한 지표다',
            ],
            answer: 1,
            explain:
              '형식 통과는 필드 구조가 맞다는 뜻일 뿐, 값이 자료에서 나온 것인지·상충 없이 정확한지는 별도 지표로 봅니다.',
            review: { label: '실패 사례와 한계', href: 'prompt-eval-limits' },
          },
          {
            q: '개발 세트 8건에서 새 프롬프트를 조정하다가 홀드아웃(검증) 세트로 최종 확인했습니다. 그 뒤 다시 프롬프트를 바꾸고 같은 홀드아웃으로 재확인하는 것은?',
            options: [
              '괜찮다 · 세트는 그대로이므로 공정하다',
              '위험하다 · 이미 노출된 세트로 다시 판단하면 그 세트에 과적합될 수 있고 새 실패 유형을 놓친다',
              '아무 문제 없다 · 개발 세트가 아니라 홀드아웃이면 언제든 재사용 가능하다',
              '문제 없지만 통계적으로 유의미하지 않다',
            ],
            answer: 1,
            explain:
              '홀드아웃은 한 번의 최종 확인용입니다. 반복 사용은 그 세트에 대한 과적합을 만들고, 다음 판단을 위해서는 새 독립 세트가 필요합니다.',
            review: { label: '실습 · 개발 세트', href: 'prompt-eval-lab' },
          },
          {
            q: '이번 실습에서 B는 정상 사례를 개선했지만 답 없는 사례에서 담당자를 지어냅니다. 이 현상을 뭐라고 부르나요?',
            options: [
              '개선 (improvement)',
              '회귀 (regression) — 이전에는 통과하던 사례가 새 프롬프트로 나빠짐',
              '오탐 (false positive)',
              '분포 이동 (distribution shift)',
            ],
            answer: 1,
            explain:
              '통과율이 전체적으로 오르더라도 특정 사례군에서 이전보다 나빠지면 회귀입니다. 사례별 매트릭스를 봐야 이 현상이 눈에 들어옵니다.',
            review: { label: 'A/B 매트릭스', href: 'prompt-eval-lab' },
          },
        ]}
      />
    </>
  )
}
