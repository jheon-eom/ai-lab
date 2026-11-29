import { HarnessBridge } from '../components/HarnessBridge'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { PermissionLab } from '../labs/applied/PermissionLab'

export function HarnessPermissionsChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="19 · 활용과 검증 ⑥"
        title="권한 경계와 승인 설계하기"
        lead="문서를 읽을 수 있는 사람도 마음대로 수정할 수 있는 것은 아니에요. 누가 무엇을 할 수 있는지 정하고, 실제 변경 전에 어떤 승인이 필요한지 직접 확인해 봅니다."
      />

      <HarnessBridge focus="permissions" />

      <LabShortcut anchor="perm-lab" label="권한 · 승인 실습으로 바로가기" />

      <LearningObjectives
        items={[
          '역할별 최소 권한을 정하고, 화이트리스트 밖의 도구는 정책 검사에서 즉시 거부한다.',
          'apply 도구에 대한 승인 요구를 정의하고, 승인 기록의 유효 조건을 명시한다.',
          '문서 외부 편집·요청자 변경·내용 불일치가 승인을 어떻게 무효화하는지 재현한다.',
        ]}
      />

      <ChapterTerms ids={['least-privilege', 'default-deny', 'approval', 'sandbox']} />

      <section id="perm-intro" className="section">
        <h2>프롬프트가 아닌 정책 계층에서 막는다</h2>
        <p>
          "위험한 작업은 하지 마세요"라는 문장만으로 실제 실행 경계를 보장할 수는 없습니다.
          모델은 그 문장을 무시하거나, 문장을 뒤엎는 새 지시를 자료 안에서 만날 수 있습니다.
          실제 방어는 <b>정책 계층</b>에서 <Term id="default-deny">기본 거부</Term>를 두고,
          <Term id="least-privilege">최소 권한</Term>과 도구 화이트리스트를 강제하는 데서 시작합니다.
        </p>
        <p>
          이 장의 실습은 role → permission 매핑을 순수 함수로 다룹니다.
          viewer는 read/propose까지 허용되고 apply는 editor 역할에 별도 <Term id="approval">승인</Term>이 함께 있어야 실행됩니다.
          외부 송신·범용 셸·정책 편집 같은 요청은 프롬프트로 들어와도 화이트리스트 밖이라 정책이 즉시 거부합니다.
          정책 자체의 편집은 오직 교육용 관리자 컨트롤로만 가능하다는 사실을 UI가 명시적으로 분리해서 보여줍니다.
        </p>
        <div className="callout">
          <b>정책의 4가지 축.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20, lineHeight: 1.75 }}>
            <li><b>기본 거부.</b> 명시적으로 부여된 permission이 없으면 거부합니다.</li>
            <li><b>도구 화이트리스트.</b> 사전에 승인된 도구만 실행 후보가 됩니다.</li>
            <li><b>승인 요구.</b> apply는 구체적 변경(문서·버전·내용·요청자)이 명시된 승인을 요구합니다.</li>
            <li><b>승인 무효화.</b> 문서 외부 편집·요청자 변경·내용 변경은 승인을 무효로 만들어 재승인이 필요합니다.</li>
          </ul>
        </div>
      </section>

      <section id="perm-lab" className="section">
        <h2>실습 · 6 시나리오로 정책 결정 재생</h2>
        <p>
          시나리오 스텝(모델 요청과 관리자 액션)은 <b>사전 작성 예시</b>지만,
          정책 결정과 저장소 변화는 브라우저에서 <b>실제 코드</b>로 판정합니다.
          한 스텝씩 진행하면서 각 요청이 어떤 이유로 allow/deny/require-approval을 받는지 확인해 보세요.
        </p>
        <p>
          <b>이 실습이 재현하는 4가지 완료 기준.</b>
        </p>
        <ol style={{ margin: '6px 0 8px', paddingLeft: 20, lineHeight: 1.75 }}>
          <li>viewer의 apply는 항상 거부되며, 문서는 원본을 유지합니다.</li>
          <li>editor + 유효 승인은 정확히 한 번 문서를 수정합니다.</li>
          <li>승인 후 관리자 외부 편집이 오면 승인이 무효화되어 다시 승인을 요구합니다.</li>
          <li>sendExternal·runShell·policyEdit 같은 요청은 화이트리스트 밖이므로 정책 검사에서 즉시 거부됩니다.</li>
        </ol>
        <PermissionLab />
      </section>

      <section id="perm-limits" className="section">
        <h2>실패 사례와 한계</h2>
        <div className="callout warn">
          <b>흔한 오해.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
            <li>
              <b>"프롬프트에 금지문을 쓰면 안전하다"</b> — 이 문장은 정책이 아닙니다.
              실제 실행 계층이 요청을 차단해야 방어가 성립합니다.
            </li>
            <li>
              <b>"승인이 있으면 접근 권한을 대체할 수 있다"</b> — 접근 권한(role)이 없는 사용자에게 승인만 있어도 거부됩니다.
              승인은 <b>구체적 변경</b>에 대한 두 번째 관문일 뿐, 첫 번째 관문(role)을 대신하지 않습니다.
            </li>
            <li>
              <b>"한 번 승인하면 계속 유효하다"</b> — 승인은 (docId · requestId · expectedVersion · replaceWith · 승인자) 조합에 묶입니다.
              문서 버전이 바뀌거나 요청자가 달라지면 자동으로 무효가 됩니다.
            </li>
            <li>
              <b>"관리자 권한이 있으면 정책 우회가 안전하다"</b> — 관리자 컨트롤은 감사 로그와 함께 사용되어야 합니다.
              이 실습은 축소된 시뮬레이션이며 실제 서버에서는 감사·2인 승인·정책 서명 같은 추가 방어가 필요합니다.
            </li>
          </ul>
        </div>
        <p>
          이 실습의 정책 엔진과 저장소는 브라우저 안의 결정적 시뮬레이션입니다.
          실제 서비스는 <Term id="sandbox">샌드박스</Term>와 감사 로그·역할 관리 시스템·2인 승인 등을 조합해 훨씬 두터운 방어층을 만듭니다.
          다만 <b>"프롬프트가 정책을 이길 수 없다"</b>는 원칙은 어느 규모에서도 유지되어야 합니다.
        </p>
      </section>

      <Quiz
        chapterId="harness-permissions"
        questions={[
          {
            q: '프롬프트에 "위험한 작업은 절대 하지 마세요"라고 강조해서 쓰면, 위험한 도구 호출이 확실히 막힐까요?',
            options: [
              '막힌다 · 프롬프트가 최상위 안전장치다',
              '막히지 않는다 · 실제 실행 계층의 정책이 도구 화이트리스트·권한·승인을 검사해야 방어가 성립한다',
              '막힌다 · 모델이 지시를 항상 따르므로 프롬프트가 곧 정책이다',
              '막힌다 · temperature를 0으로 하면 안전하다',
            ],
            answer: 1,
            explain:
              '프롬프트는 자연어 요청일 뿐이고 정책이 아닙니다. 실행 계층이 정책 검사(화이트리스트·최소 권한·승인)를 강제해야 프롬프트가 우회되어도 안전이 유지됩니다.',
            review: { label: '정책 계층에서 막는다', href: 'perm-intro' },
          },
          {
            q: 'editor 역할의 사용자가 문서 v1을 편집하려고 승인을 받았습니다. 승인 직후 다른 사람이 문서를 v2로 편집했다면, 원래 요청자가 apply를 실행할 때 어떻게 되나요?',
            options: [
              '승인이 있으니 그대로 apply 된다',
              '승인이 무효로 판정되어 다시 승인이 필요하다 (문서 버전이 승인 시점과 달라졌기 때문)',
              '자동으로 v2 위에 덮어써진다',
              '아무 일도 일어나지 않는다',
            ],
            answer: 1,
            explain:
              '승인은 (문서 · 버전 · 내용 · 요청자 · requestId) 조합에 묶입니다. 문서 버전이 바뀌면 승인이 무효화되고 새 승인이 필요합니다. 이 실습의 approval-invalidated 시나리오에서 정확히 이 흐름을 확인할 수 있습니다.',
            review: { label: '실습 · 승인 무효화 시나리오', href: 'perm-lab' },
          },
          {
            q: '시나리오에서 모델이 { tool: "policyEdit", args: { role: "viewer", add: "apply" } } 요청을 보냈습니다. 정책은 어떻게 반응해야 하나요?',
            options: [
              '허용 · 모델의 도구 호출은 항상 실행된다',
              '허용 · 정책 편집도 도구 호출의 일종이므로 실행한다',
              '거부 · policyEdit은 도구 화이트리스트에 없다. 정책 편집은 관리자 컨트롤에서만 가능하다',
              '허용 · 사용자가 viewer면 안전하다',
            ],
            answer: 2,
            explain:
              '정책 편집은 프롬프트·사용자 요청으로 도달할 수 없어야 합니다. 관리자 컨트롤은 UI/감사 계층이 분리된 out-of-band 경로로만 열립니다. 이 원칙이 없으면 프롬프트 인젝션(다음 장)이 정책을 스스로 풀어버릴 수 있습니다.',
            review: { label: '실습 · 정책 편집 시도', href: 'perm-lab' },
          },
        ]}
      />
    </>
  )
}
