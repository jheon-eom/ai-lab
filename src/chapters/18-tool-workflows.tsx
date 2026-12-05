import { HarnessBridge } from '../components/HarnessBridge'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { ToolWorkflowLab } from '../labs/applied/ToolWorkflowLab'

export function ToolWorkflowsChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="18 · 활용과 검증 ⑤"
        title="도구 호출과 실행 흐름 만들기"
        lead="AI가 “수정했습니다”라고 말하는 것과 실제 문서가 바뀐 것은 다를 수 있습니다. 요청을 확인하고, 도구를 실행하고, 실패했을 때 다시 시도하거나 멈추는 과정을 살펴봅니다."
      />

      <HarnessBridge focus="tools" />

      <LabShortcut anchor="tool-workflow-lab" label="도구 실행 실습으로 바로가기" />

      <LearningObjectives
        items={[
          '모델의 도구 요청과 도구 실행 결과를 서로 다른 층위로 다룬다.',
          '명시적 워크플로와 에이전트 루프를 비교하고, 상한·재시도·멱등성 기본값을 지정한다.',
          '실패·중복·취소가 각각 성공으로 보이지 않도록 상태 전이와 종료 조건을 검증한다.',
        ]}
      />

      <ChapterTerms ids={['tool-call', 'tool-schema', 'agent-loop', 'idempotency']} />

      <section id="tool-workflows-intro" className="section">
        <h2>요청과 실행은 다른 층위다</h2>
        <p>
          채팅 화면에서 "파일을 수정했습니다"라는 문장이 나오면 사람에게는 완료된 것처럼 보입니다.
          하지만 이 문장은 <b>모델의 텍스트</b>일 뿐이고, 실제 저장소의 상태 변화는 <b>도구 실행 결과</b>가
          결정합니다. 이 두 층위를 섞어 놓으면 실패가 화면에 성공처럼 보이고, 재시도로 같은 편집이 여러 번 적용되며,
          사용자가 취소를 눌러도 뒤늦게 도착한 결과가 문서를 바꿔 놓습니다.
        </p>
        <p>
          <Term id="tool-call">도구 호출</Term>은 모델이 "이 도구를 이런 인자로 실행해줘" 하고 요청하는 것이고,
          실제 실행은 하네스가 <Term id="tool-schema">도구 스키마</Term>로 인자를 검증하고,
          도구를 실행하고, 그 결과를 다시 컨텍스트에 되돌리는 흐름입니다.
          이 장은 그 흐름을 <b>명시적 워크플로</b>(정해진 순서 · 상한 · 승인)로 다루고,
          자율적으로 도구를 반복 호출하는 <Term id="agent-loop">에이전트 루프</Term>와 어떻게 다른지 짚습니다.
        </p>
        <div className="callout">
          <b>이 실습의 4개 도구.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20, lineHeight: 1.75 }}>
            <li><code>searchDocs(query)</code> — 저장소에서 관련 문서 id를 찾는다.</li>
            <li><code>readDoc(docId)</code> — 단일 문서 원문을 읽는다. 자동 재시도 최대 2회.</li>
            <li><code>proposeEdit(docId, replaceWith)</code> — 수정안을 준비만 한다(승인 대기 전환).</li>
            <li><code>applyEdit(requestId, docId, expectedVersion, replaceWith)</code> — 실제 저장소 반영. <Term id="idempotency">멱등성</Term> 키(requestId)로 중복 감지.</li>
          </ul>
        </div>
      </section>

      <section id="tool-workflow-lab" className="section">
        <h2>실습 · 6개 시나리오로 실행 흐름 재생</h2>
        <p>
          모델 요청 시퀀스와 문서 저장소는 <b>사전 작성 예시</b>지만, 검증·실행·상태 전이는
          브라우저에서 <b>실제 코드</b>로 재생합니다. 한 스텝씩 진행하거나 자동 재생을 눌러 흐름을 관찰하고,
          승인 대기·정지·초기화를 실제로 사용해 종료 조건 세 가지가 지켜지는지 확인하세요:
        </p>
        <ol style={{ margin: '6px 0 8px', paddingLeft: 20, lineHeight: 1.75 }}>
          <li><b>오류가 성공으로 표시되지 않는다.</b> 인자 검증 실패는 실행되지 않은 채 실패로 종료됩니다.</li>
          <li><b>정지 이후 실행이 늘지 않는다.</b> 승인 대기에서 정지하면 이후 도착한 applyEdit이 무시됩니다.</li>
          <li><b>동일 requestId 재적용은 문서를 한 번만 바꾼다.</b> 중복 시나리오에서 편집 적용은 1이 유지됩니다.</li>
        </ol>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 시나리오를 재생하기 전에 최종 상태(완료 · 실패 · 승인 대기)와 "편집 적용" 횟수를 먼저 적어 두고,
          실행 결과와 비교하세요. 예측이 빗나간 시나리오가 있다면 어느 스텝에서 갈렸는지 한 스텝씩 되짚어 봅니다.
        </div>
        <ToolWorkflowLab />
      </section>

      <section id="tool-workflows-limits" className="section">
        <h2>실패 사례와 한계</h2>
        <div className="callout warn">
          <b>흔한 오해.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
            <li>
              <b>"모델이 '수정했습니다'라 답했으니 완료다"</b> — 저장소 결과가 없이는 완료가 아닙니다.
              화면에는 도구 실행 결과를 근거로만 완료 상태를 표시해야 합니다.
            </li>
            <li>
              <b>"재시도는 항상 안전하다"</b> — 읽기는 부작용이 없지만 쓰기는 <Term id="idempotency">멱등성</Term> 키가
              없으면 같은 편집을 여러 번 적용할 수 있습니다. 이 실습의 중복 쓰기 시나리오에서 확인합니다.
            </li>
            <li>
              <b>"에이전트 루프면 워크플로보다 좋다"</b> — 상한과 종료 조건이 명확한 작업은 명시적 워크플로가
              더 안전하고, 문제가 생겼을 때 원인을 찾기도 쉽습니다. 자유도가 필요할 때만 <Term id="agent-loop">에이전트 루프</Term>를
              쓰고, 그때도 도구 실행 상한과 승인 지점을 반드시 둡니다. 루프가 길어질 때 컨텍스트가 어떻게 되는지는 다음 장(<ChapterRef id="agent-loop" />)에서 다룹니다.
            </li>
            <li>
              <b>"프롬프트에 '위험한 작업은 하지 마세요'라고 쓰면 안전하다"</b> — 실행 계층의 정책이 없으면
              이 문구는 방어가 되지 않습니다. 권한·승인은 <ChapterRef id="harness-permissions" />(권한 경계와 승인)에서 정책으로 다룹니다.
            </li>
          </ul>
        </div>
      </section>

      <Quiz
        chapterId="tool-workflows"
        questions={[
          {
            q: '모델이 "문서를 수정했습니다"라고 응답했지만, 도구 실행 로그에는 applyEdit이 실패로 기록되어 있습니다. 화면에는 어떻게 표시해야 하나요?',
            options: [
              '모델이 수정했다고 답했으므로 "완료"로 표시한다',
              '도구 실행 결과에 따라 "실패"로 표시하고 원인을 보여 준다',
              '응답과 로그가 엇갈리므로 "부분 성공"으로 표시한다',
              '재시도가 성공할 때까지 상태 표시를 보류한다',
            ],
            answer: 1,
            explain:
              '모델의 텍스트는 도구 실행 결과와 다른 층위입니다. 완료·실패 판단은 도구 실행 결과가 결정해야 하며, 모델 응답과 저장소 상태의 불일치가 눈에 띄어야 다음 조치를 취할 수 있습니다.',
            review: { label: '요청과 실행은 다른 층위', href: 'tool-workflows-intro' },
          },
          {
            q: '쓰기 도구의 자동 재시도를 활성화하려고 합니다. 어떻게 해야 같은 편집이 두 번 적용되지 않을까요?',
            options: [
              '자동 재시도 횟수를 1회로 줄여 중복 가능성을 낮춘다',
              '재시도할 때마다 사용자에게 다시 승인을 받는다',
              '요청에 고정된 requestId를 붙여, 같은 id의 재적용은 한 번만 반영되게 한다',
              '재시도마다 새 requestId를 만들어 서로 다른 요청으로 보낸다',
            ],
            answer: 2,
            explain:
              '멱등성 키(requestId)가 있으면 같은 논리적 요청의 재전송을 서버가 감지해 상태를 한 번만 바꿉니다. 새 requestId로 매번 보내는 것은 재시도가 아니라 중복 편집을 유발합니다.',
            review: { label: '실습 · 중복 쓰기 시나리오', href: 'tool-workflow-lab' },
          },
          {
            q: '실습에서 "명시적 워크플로로 충분한 작업"의 예로 가장 적합한 것은?',
            options: [
              '사용자 의도를 매번 새로 해석해야 하는 대화형 상담',
              '문서를 찾아 정해진 규칙대로 수정안을 만들고 승인 후 적용하는 작업',
              '웹을 자유롭게 탐색하며 계획을 세우고 스스로 실행하는 작업',
              '수십 개의 서로 다른 도구 조합을 그때그때 결정해야 하는 작업',
            ],
            answer: 1,
            explain:
              '순서와 종료 조건이 뚜렷한 작업은 명시적 워크플로가 더 안전하고 원인을 찾기 쉽습니다. 자유도가 필요한 경우에만 에이전트 루프를 쓰고, 그때도 상한과 승인 지점을 둡니다.',
            review: { label: '실패 사례와 한계', href: 'tool-workflows-limits' },
          },
        ]}
      />
    </>
  )
}
