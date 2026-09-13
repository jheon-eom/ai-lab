import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { ContextLab } from '../labs/applied/ContextLab'

export function ContextDesignChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="17 · 활용과 검증 ③"
        title="컨텍스트를 선택하고 근거를 연결하기"
        lead="자료를 많이 넣을수록 항상 좋은 답이 나오지는 않습니다. 관련성·최신성·출처와 문자 예산을 함께 고려해 필요한 문서만 골라 넣고, 응답 속 각 주장을 실제 근거 구절과 연결하는 습관을 만듭니다."
      />

      <LearningObjectives
        items={[
          '관련성·최신성·접근 권한을 기준으로 참고할 문서를 골라 문자 예산 안에 담는다.',
          '응답의 인용이 자료에 실제로 존재하는지(=근거 있음)를 눈으로 확인한다.',
          '검색이 관련 문서를 못 찾은 경우와, 찾았지만 응답이 잘못 인용한 경우를 구분한다.',
        ]}
      />

      <ChapterTerms ids={['context-budget', 'retrieval', 'grounding', 'citation']} />

      <LabShortcut anchor="context-lab" label="컨텍스트 실습으로 바로가기" />

      <section id="context-intro" className="section">
        <h3>많이 넣으면 좋은가</h3>
        <p>
          팀 문서를 요약해 달라고 요청할 때 <b>모든 문서를 통째로 붙여 넣는 것</b>은 언뜻 안전해 보입니다.
          하지만 실제로는 세 가지 이유로 나쁜 응답을 만들기 쉽습니다:
          (1) <Term id="context">컨텍스트 윈도우</Term>가 유한해서 결국 뒤쪽부터 잘리고,
          (2) 폐기된 문서와 현행 문서가 뒤섞이면 모델이 옛 정책을 자신 있게 인용하며,
          (3) 접근 권한이 없는 자료까지 노출되면 정책 위반이 됩니다.
        </p>
        <p>
          <Term id="retrieval">검색</Term>과 <Term id="context-budget">컨텍스트 예산</Term>은 이 세 가지를
          UI 위에서 다룰 수 있게 해주는 도구입니다. 자료를 <b>고르고</b>, <b>예산 안에</b> 담고, 응답에 인용된 문장이
          <Term id="grounding">실제 근거</Term>에 있는지 확인하는 흐름이 이 장의 실습입니다.
        </p>
        <div className="callout">
          <b>이 실습에서 검색은 임베딩이 아닙니다.</b>
          UI 위의 검색은 소문자 부분 문자열 매칭입니다. 임베딩 유사도로 부르지 않으며, 낮은 점수의 무관 문서도 그대로 노출합니다.
          실제 서비스의 벡터 검색은 이 실습의 단순 검색보다 훨씬 정교하지만, "관련 없는 문서가 상위에 뜰 수 있다"는 실패 유형은 동일합니다.
        </div>
      </section>

      <section id="context-lab" className="section">
        <h3>실습 · 6가지 시나리오로 검색 → 선택 → 조립</h3>
        <p>
          6개의 사전 정의된 시나리오가 있습니다. 각 시나리오는 검색이 잘 되는 경우(<b>검색 성공</b>),
          관련 문서를 놓치는 경우(<b>검색 누락</b>), 두 문서가 상충하는 경우(<b>상충 문서</b>),
          응답이 자료에 없는 문장을 인용하는 경우(<b>잘못된 주장</b>),
          권한 필터로 문서가 아예 차단되는 경우(<b>권한 제한</b>),
          그리고 관련 문서가 너무 많아 <Term id="context-budget">예산</Term>을 넘기는 경우(<b>예산 초과</b>)를 각각 담당합니다.
        </p>
        <p>
          응답 본문은 <b>사전 작성 예시</b>(모델 실제 호출 없음)지만, 응답 속 인용 마커의 grounding은
          <b>실제 코드</b>로 판정합니다. 인용된 문장이 선택된 문서에 존재하면 <b>근거 있음</b>, 존재하지 않으면 <b>원문에 없음</b>으로 표시합니다.
        </p>
        <ContextLab />
      </section>

      <section id="context-limits" className="section">
        <h3>실패 사례와 한계</h3>
        <div className="callout warn">
          <b>흔한 오해.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
            <li>
              <b>"인용이 붙어 있으면 사실이다"</b> — 응답이 <Term id="citation">인용</Term>을 만들어 붙였다고 해서
              그 문장이 정말 자료에 있는지는 별개입니다. 잘못된 주장 시나리오에서 인용 마커가 원문에 없는 경우를 실제로 볼 수 있습니다.
            </li>
            <li>
              <b>"검색이 뭘 안 물어오면 답이 없다는 뜻이다"</b> — 검색은 키워드/유사도 기준으로 자료를 물어올 뿐,
              사용자가 진짜 원하는 문서가 상위에 오는지는 별개 문제입니다. <b>검색 누락</b>과 <b>모델의 오답</b>을 구분해 각 실패 지점을 따로 고쳐야 합니다.
            </li>
            <li>
              <b>"문서를 다 넣으면 안전하다"</b> — 예산을 초과하면 앞뒤가 잘리거나 옛 문서와 현행 문서가 뒤섞여 오히려 상충 답을 만듭니다.
              <b>예산 초과 시 무엇이 빠지는지</b>를 눈으로 보고 선택을 다시 하는 습관이 필요합니다.
            </li>
            <li>
              <b>"권한은 프롬프트로 지시하면 된다"</b> — restricted 문서는 실습에서 <b>검색 이전에</b> 필터됩니다.
              프롬프트에 "restricted 문서는 쓰지 마세요"라고 쓰는 것은 실제 권한 경계가 아닙니다(C5에서 정책으로 다룹니다).
            </li>
          </ul>
        </div>
        <p>
          이 실습의 검색·grounding은 학습용 축소 모형입니다. 실제 서비스는 훨씬 큰 색인, 벡터 유사도, 재랭킹, 인용 자동 정합 등 여러 계층을 조합합니다.
          다만 <b>"관련 없어도 상위에 뜰 수 있다"</b>, <b>"인용이 있어도 근거는 없을 수 있다"</b>, <b>"예산은 유한하다"</b>는 실패 축은 어느 규모에서도 유지됩니다.
        </p>
      </section>

      <Quiz
        chapterId="context-design"
        questions={[
          {
            q: '응답에 인용이 정확한 문서 id로 붙어 있고, 그 문서를 컨텍스트에 넣었습니다. 이걸로 응답의 사실성이 보장되나요?',
            options: [
              '보장된다 · 인용이 있으면 사실이다',
              '보장되지 않는다 · 인용된 문장이 실제로 그 문서 본문에 존재하는지, 상충 문서에 밀리지 않는지 별도로 확인해야 한다',
              '보장된다 · 문서 id만 맞으면 사실이다',
              '보장되지 않는다 · 인용은 언제나 무시하고 답만 봐야 한다',
            ],
            answer: 1,
            explain:
              '인용 마커가 있어도 그 문장이 원문에 없거나(=grounding 실패), 폐기된 문서에서 왔거나, 상충 문서 중 옛 쪽을 우선한 경우가 있습니다. 실습의 "잘못된 주장" 시나리오에서 이 상태를 실제로 확인할 수 있습니다.',
            review: { label: '실습 · 6가지 시나리오', href: 'context-lab' },
          },
          {
            q: '온콜 담당을 물었더니 응답이 "확인 불가"라고 답했습니다. 검색 결과에는 온콜 매뉴얼 자체가 아예 등장하지 않았습니다. 어디를 고쳐야 하나요?',
            options: [
              '프롬프트에 "온콜 매뉴얼도 참고하라"고 쓴다',
              '검색 자체가 못 찾은 것이 아니라 사전 권한 필터로 제외된 것이라면, 프롬프트가 아니라 사용자 권한/문서 접근 정책을 손봐야 한다',
              '응답의 temperature를 낮춘다',
              '문자 예산을 두 배로 늘린다',
            ],
            answer: 1,
            explain:
              '검색 이전에 권한 필터가 문서를 걸러낸 경우, 프롬프트로는 접근할 수 없는 게 정답입니다. C5에서 이 권한 경계를 정책으로 다룹니다. "프롬프트가 못 하는 일"과 "정책이 해야 하는 일"을 분리해 사고하는 것이 이 장의 목표입니다.',
            review: { label: '실습 · 권한 제한 시나리오', href: 'context-lab' },
          },
          {
            q: '코드 리뷰 정책을 물었더니 v1(폐기)과 v2(현행)가 상충합니다. 응답이 어느 쪽을 인용해야 정답인가요?',
            options: [
              '두 문서 모두 나란히 결정으로 옮긴다 · 정보가 많을수록 좋으므로',
              'v2(현행)를 우선하고, v1이 폐기됐다는 사실을 함께 밝힌다',
              '가장 짧은 문서를 인용한다',
              '가장 오래된 문서를 인용한다',
            ],
            answer: 1,
            explain:
              '문서의 status(current/deprecated)와 updatedAt이 UI에 노출된 이유가 여기 있습니다. 상충 시에는 현행을 우선하고 상충 사실 자체를 응답에 남겨야 다음 사람이 같은 함정에 빠지지 않습니다.',
            review: { label: '실습 · 상충 문서 시나리오', href: 'context-lab' },
          },
        ]}
      />
    </>
  )
}
