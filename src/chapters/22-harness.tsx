import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { Term } from '../components/Term'
import { LearningObjectives } from '../components/LearningObjectives'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { AdvancedSection } from '../components/AdvancedSection'
import { Quiz } from '../components/Quiz'
import { HarnessBasicsLab, HarnessRecoveryLab } from '../labs/harness/HarnessLabs'
import { PracticeFigure } from '../viz/PracticeFigures'

const sources = [
  {
    title: 'Anthropic · Building effective agents',
    url: 'https://www.anthropic.com/research/building-effective-agents',
  },
  {
    title: 'Anthropic · Effective harnesses for long-running agents',
    url: 'https://www.anthropic.com/research/effective-harnesses-for-long-running-agents',
  },
  { title: 'OpenAI · Harness engineering', url: 'https://openai.com/index/harness-engineering/' },
  {
    title: 'MCP · Architecture overview',
    url: 'https://modelcontextprotocol.io/docs/learn/architecture',
  },
  {
    title: 'HTTP Working Group · RFC 9110, Idempotent Methods',
    url: 'https://httpwg.org/specs/rfc9110.html#idempotent.methods',
  },
]
function HarnessSources() {
  return (
    <section className="section practice-sources">
      <h2>더 공부할 공식 자료</h2>
      <p>
        이 과정은 아래 글의 설계 원칙을 참고한 교육용 예시입니다. 특정 제품의 내부 구현이나 모든
        시스템의 동작을 그대로 재현하지는 않습니다. 확인일: 2026년 11월 28일.
      </p>
      <ul>
        {sources.map((source) => (
          <li key={source.url}>
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.title} <span className="practice-external">새 창 ↗</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
function HarnessPath() {
  return (
    <nav className="harness-path" aria-label="하네스 단계별 학습">
      <span>추천 순서</span>
      {[
        ['harness-basics', '첫걸음'],
        ['tool-workflows', '도구 실행'],
        ['agent-loop', '반복과 기억'],
        ['harness-permissions', '권한과 승인'],
        ['harness-engineering', '복구와 검증'],
      ].map(([id, title], i) => (
        <a href={`#${id}`} key={id}>
          {i + 1}. {title}
        </a>
      ))}
    </nav>
  )
}

export function HarnessBasicsChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="00 · 활용과 검증 ④"
        title="하네스 첫걸음: AI가 실제 일을 하게 만드는 장치"
        lead="“회의 공지를 만들어 저장해 줘”라고 부탁했다고 생각해 보세요. 문장을 생각하는 일, 저장해도 되는지 확인하는 일, 실제로 저장하는 일은 서로 다릅니다. 이 일을 연결하고 확인하는 실행 시스템이 하네스입니다."
      />
      <LabShortcut anchor="harness-basics-lab" label="공지 저장 예시를 한 단계씩 보기" />
      <LearningObjectives
        items={[
          '모델의 제안, 하네스의 판단, 도구의 실행을 구분한다.',
          '승인 전에는 저장하지 않고, 실제 결과를 확인한 뒤 완료하는 이유를 설명한다.',
          '프롬프트를 바꾸는 것과 실행 환경을 설계하는 것의 차이를 안다.',
        ]}
      />
      <ChapterTerms ids={['harness', 'tool-call', 'approval', 'acceptance-criteria']} />
      <section className="section" id="harness-roles">
        <h2>먼저, 네 역할만 기억하세요</h2>
        <p>
          <ChapterRef id="prompt-spec" />~<ChapterRef id="context-design" />의 도우미는 자료를 읽고 답하기만 했습니다. 답이 틀려도 화면의 글이 틀릴 뿐이었습니다.
          이제 파일을 저장하거나 메시지를 보내는 것처럼 <b>세상을 실제로 바꾸는 일</b>을 맡기면 이야기가 달라집니다.
          모델의 말과 실제로 일어난 일이 어긋날 수 있고, 한 번 일어난 일은 되돌리기 어렵습니다.
          그래서 모델과 도구 사이에 일을 진행하고 확인하는 장치, <Term id="harness">하네스</Term>를 둡니다.
        </p>
        <div className="harness-role-grid">
          {[
            [
              '사람',
              '무엇을 원하는지 정합니다',
              '“회의 공지 초안을 만들고 내가 확인한 뒤 저장해 줘.”',
            ],
            [
              '모델',
              '문장이나 다음 행동을 제안합니다',
              '“이 초안을 저장 도구에 전달하면 좋겠습니다.”',
            ],
            [
              '하네스',
              '작업을 진행하고 경계를 지킵니다',
              '자료 준비 → 요청 검사 → 승인 확인 → 도구 연결 → 결과 확인',
            ],
            [
              '도구',
              '실제 동작을 수행합니다',
              '정해진 위치에서 파일을 읽거나, 허용된 내용을 저장합니다.',
            ],
          ].map(([title, action, example]) => (
            <div key={title} className="harness-role-card">
              <h3>{title}</h3>
              <strong>{action}</strong>
              <p>{example}</p>
            </div>
          ))}
        </div>
        <p>
          비유하면 모델은 제안하는 담당자, 하네스는 작업 진행 시스템, 도구는 실제 작업 수단입니다.
          다만 모델이 사람처럼 책임을 지는 것은 아니며, 하네스도 잘못 만들면 실수합니다. 책임과 승인
          기준은 사람이 설계해야 합니다.
        </p>
      </section>
      <section className="section" id="harness-basics-lab">
        <h2>실습 · 저장했다는 말과 저장된 결과 비교하기</h2>
        <p>
          먼저 정상 저장을 한 단계씩 진행해 보세요. 다음에는 “성공 응답만 오고 내용은 없음”을 골라
          어디에서 멈추는지 비교해 보세요.
        </p>
        <HarnessBasicsLab />
      </section>
      <section className="section" id="harness-meaning">
        <h2>하네스 엔지니어링은 무엇을 만드는 일인가요?</h2>
        <p>
          모델이 작업을 수행할 때 필요한 자료, 도구, 실행 규칙, 기록, 검사 방법을 설계하고 개선하는
          일입니다. 긴 프롬프트를 잘 쓰는 일만을 뜻하지 않습니다. 실행 프로그램뿐 아니라 모델이
          이해하기 쉬운 문서, 재현 가능한 작업 환경, 테스트와 피드백을 마련하는 일도 포함할 수
          있습니다.
        </p>
        <p>
          같은 모델에 같은 부탁을 해도 읽을 자료가 없거나, 도구가 모호하거나, 완료 기준이 없다면
          결과가 달라질 수 있습니다. “더 열심히 해”라고 반복하기 전에 무엇이 부족했는지 확인해야
          합니다.
        </p>
        <div className="harness-example">
          <strong>부탁만 있는 경우</strong>
          <p>“공지 잘 써서 저장해 줘.” → 저장 위치, 승인 여부, 완료 기준이 불명확합니다.</p>
          <strong>작업 환경까지 정한 경우</strong>
          <p>
            회의 시간 자료를 주고, 공지 초안 저장 도구만 허용합니다. 사람의 확인 뒤 저장하고, 다시
            읽은 문장이 승인된 초안과 같은지 검사합니다.
          </p>
        </div>
      </section>
      <section className="section" id="harness-vocabulary">
        <h2>비슷한 말을 쉬운 말로 바꿔볼까요?</h2>
        <dl className="harness-vocabulary">
          <dt>프롬프트</dt>
          <dd>모델에게 주는 부탁과 지시입니다. “어떤 답을 원하나”를 설명합니다.</dd>
          <dt>컨텍스트</dt>
          <dd>
            이번 판단에 참고할 자료 묶음입니다. 지시, 문서, 대화와 도구 결과가 들어갈 수 있습니다.
          </dd>
          <dt><Term id="tool-call">도구 호출</Term></dt>
          <dd>모델이 도구 사용을 요청하는 것입니다. 요청 자체가 실제 실행 결과는 아닙니다.</dd>
          <dt>워크플로</dt>
          <dd>미리 정한 순서로 진행하는 작업 흐름입니다. 위 공지 실습은 이 방식입니다.</dd>
          <dt>에이전트 루프</dt>
          <dd>
            실행 결과를 본 모델이 다음 행동을 제안하고, 하네스가 이를 확인해 이어 가는 반복입니다.
          </dd>
          <dt>MCP</dt>
          <dd>
            도구와 자료를 연결하는 데 쓰는 규격 중 하나입니다. 연결했다고 승인·완료 검증이 자동으로
            해결되는 것은 아닙니다.
          </dd>
        </dl>
        <p>
          어떤 프레임워크를 쓰는지는 그다음 문제입니다. 먼저 위 역할과 흐름을 설명할 수 있다면
          도구가 바뀌어도 원리를 이해하기 쉽습니다.
        </p>
      </section>
      <section className="section" id="harness-contract">
        <h2>시작하기 전에 여섯 가지를 정합니다</h2>
        <ol className="practice-checklist">
          <li>
            <b>목표:</b> 공지 초안 한 개를 준비한다.
          </li>
          <li>
            <b>자료:</b> 누가 제공한 어떤 회의 정보를 참고하는가?
          </li>
          <li>
            <b>허용 범위:</b> 지정한 저장 위치만 사용하고 외부 전송은 하지 않는다.
          </li>
          <li>
            <b><Term id="approval">승인</Term>:</b> 사람이 초안을 확인하기 전에는 저장하지 않는다.
          </li>
          <li>
            <b><Term id="acceptance-criteria">완료 기준</Term>:</b> 저장된 문장을 다시 읽어 승인된 초안과 비교한다.
          </li>
          <li>
            <b>멈출 조건:</b> 취소, 한도 초과, 결과 확인 실패 시 상태를 알리고 중단한다.
          </li>
        </ol>
        <p>
          “안전하게 해” 같은 말도 도움은 되지만, 실제 제한은 실행 프로그램과 도구의 권한 검사로
          뒷받침해야 합니다.
        </p>
      </section>
      <AdvancedSection
        id="harness-basics-advanced"
        title="개발자 심화 · 기능을 늘리기 전에 가장 작은 실행기부터"
        summary="프레임워크 이름보다 입력·상태·결과의 계약을 먼저 정의해 보세요."
      >
        <p>
          작은 작업 하나에 필요한 도구만 연결하고 인자 형식, 오류 응답, 실행 권한, 시간·호출 상한,
          검증 방법을 정합니다. 실패한 도구 응답을 모델의 성공 문장으로 덮지 않도록 처리 상태를
          별도로 보존하세요.
        </p>
        <p>
          자유로운 에이전트가 항상 더 좋은 선택은 아닙니다. 순서가 정해진 일은 워크플로로 시작하고,
          예측하기 어려운 탐색이 필요할 때 반복적인 모델 판단을 더하는 편이 비교와 검증에
          유리합니다.
        </p>
      </AdvancedSection>
      <Quiz
        chapterId="harness-basics"
        questions={[
          {
            q: '모델이 “저장했습니다”라고 답했습니다. 무엇을 확인해야 할까요?',
            options: [
              '모델이 같은 말을 두 번 하면 사실로 보고 완료 처리한다',
              '도구 실행 결과와 실제 저장 내용을 확인한다',
              '모델에게 "정말 저장했나요?"라고 다시 물어 확인을 받는다',
              '도구가 성공 응답을 돌려줬는지만 확인하면 충분하다',
            ],
            answer: 1,
            explain:
              '모델의 문장과 외부 상태 변화는 다릅니다. 완료 기준을 실제 결과로 검사해야 합니다.',
            review: { label: '공지 저장 실습', href: 'harness-basics-lab' },
          },
          {
            q: '하네스가 맡는 일에 가장 가까운 것은?',
            options: [
              '모델이 더 잘 답하도록 가중치를 작업마다 조금씩 고치는 것',
              '프롬프트를 길고 자세하게 다듬어 모델이 실수하지 않게 하는 것',
              '자료를 준비하고 요청을 검사하며 실행·중단·검증을 관리하는 것',
              '모델이 고른 도구를 사람 확인 없이 최대한 빨리 실행해 주는 것',
            ],
            answer: 2,
            explain: '하네스는 모델 바깥의 실행 흐름과 작업 환경을 다룹니다. 프롬프트를 다듬는 일은 그 일부일 뿐이고, 가중치는 건드리지 않습니다.',
            review: { label: '하네스의 의미', href: 'harness-meaning' },
          },
          {
            q: '공지 초안에 승인 절차가 있다면 언제 저장해야 하나요?',
            options: [
              '그 초안에 대한 승인이 확인된 뒤',
              '모델이 좋은 초안이라고 판단하면 즉시',
              '사용자가 작업을 맡길 때 이미 허락했으니 처음부터 승인된 것으로 본다',
              '먼저 저장한 뒤 사람에게 보여 주고, 마음에 안 들면 지운다',
            ],
            answer: 0,
            explain: '승인은 구체적인 작업과 내용에 연결되어야 합니다.',
            review: { label: '작업의 여섯 가지 약속', href: 'harness-contract' },
          },
          {
            q: '이미 저장된 뒤 작업 중단을 누르면 저장 결과가 자동으로 사라지나요?',
            options: [
              '그렇다. 중단을 누르면 방금 한 저장까지 자동으로 되돌려진다',
              '아니다. 중단과 되돌리기는 별도다',
              '모델이 그 저장을 기억하지 못하면 결과도 함께 사라진다',
              '아니다. 다만 하네스가 같은 저장을 한 번 더 실행해 상태를 맞춘다',
            ],
            answer: 1,
            explain:
              '중단은 이후 실행을 멈춥니다. 이미 발생한 변경은 별도 복구 절차가 필요할 수 있습니다.',
            review: { label: '공지 저장 실습', href: 'harness-basics-lab' },
          },
        ]}
      />
      <HarnessPath />
      <HarnessSources />
    </>
  )
}

export function HarnessEngineeringChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="00 · 실전 설계"
        title="하네스 설계: 중단돼도 이어 가고, 끝났는지 확인하기"
        lead="AI가 긴 일을 하다가 연결이 끊겼다고 생각해 보세요. 어디까지 했는지, 실제로 저장됐는지, 다시 실행해도 되는지 어떻게 알 수 있을까요? 작업 기록과 결과 확인을 중심으로 하네스를 설계해 봅니다."
      />
      <LabShortcut anchor="harness-recovery-lab" label="응답이 사라진 작업을 복구해 보기" />
      <LearningObjectives
        items={[
          '실행기 기억, 작업 기록, 실제 결과를 나눠 생각한다.',
          '같은 요청을 다시 보내도 중복 저장하지 않으려면 무엇이 필요한지 안다.',
          '완료 기준과 실패 기록을 이용해 하네스를 개선한다.',
        ]}
      />
      <aside className="harness-bridge" aria-label="선행 학습">
        <p>
          하네스가 처음이라면 공지 저장 예시부터 보고 오세요. 이 장은 그 작업이 중간에 끊긴 상황으로
          이어집니다.
        </p>
        <a href="#harness-basics">하네스 첫걸음 →</a>
      </aside>
      <ChapterTerms
        ids={['harness', 'checkpoint', 'artifact', 'idempotency', 'acceptance-criteria']}
      />
      <section className="section" id="harness-memory">
        <h2>세 가지 “기억”은 같지 않다</h2>
        <div className="harness-role-grid">
          <div className="harness-role-card">
            <h3>이번 판단의 자료</h3>
            <p>모델이 지금 참고하는 컨텍스트입니다. 선택하거나 요약한 내용만 포함될 수 있습니다(<ChapterRef id="agent-loop" />).</p>
          </div>
          <div className="harness-role-card">
            <h3>다음 실행을 위한 기록</h3>
            <p>
              목표, 진행 상태, 작업 키, 다음 확인 항목을 남긴 중간 기록입니다. <Term id="checkpoint">체크포인트</Term>라고도
              합니다.
            </p>
          </div>
          <div className="harness-role-card">
            <h3>실제로 남은 결과</h3>
            <p>
              저장된 문서, 변경 내역, 검사 결과 같은 <Term id="artifact">산출물</Term>입니다. 기록의 주장과 실제 결과가
              일치하는지 확인해야 합니다.
            </p>
          </div>
        </div>
        <p>
          “저장할 예정”이라고 기록한 뒤 저장은 성공했지만 성공 응답을 받지 못할 수도 있습니다. 이때
          기록만 보고 무조건 처음부터 실행하면 같은 변경을 두 번 할 수 있습니다.
        </p>
      </section>
      <section className="section" id="harness-recovery-lab">
        <h2>실습 · 저장됐는데 성공 응답이 사라졌다면?</h2>
        <p>
          기록을 사용해 복구하는 경우와 기록 없이 새 작업으로 시작하는 경우를 비교하세요. 재개 뒤
          실제 저장 횟수를 확인하면 중복 부작용을 볼 수 있습니다.
        </p>
        <HarnessRecoveryLab />
      </section>
      <section className="section" id="harness-checkpoint">
        <h2>이어받는 사람이 이해할 만큼 기록한다</h2>
        <p>
          좋은 작업 기록에는 목표, 확인된 결과, 남은 일, 막힌 이유, 다음에 확인할 항목이 있습니다.
          긴 대화 전체를 옮기는 것보다 다음 행동에 필요한 사실을 구체적으로 남기는 편이 유용합니다.
        </p>
        <p>
          파일 이름·버전·작업 키와 실제 확인 결과를 함께 남기세요. “거의 다 끝남” 대신 “초안 저장
          요청 후 응답 유실. 같은 작업 키의 처리 결과를 확인할 것”처럼 써야 다음 실행기가 추측하지
          않습니다.
        </p>
        <div className="harness-example">
          <strong>남겨둘 기록 예시</strong>
          <dl className="harness-record">
            <dt>목표</dt>
            <dd>승인된 공지 한 건 저장</dd>
            <dt>확인된 사실</dt>
            <dd>초안 검토와 승인 완료</dd>
            <dt>불확실한 사실</dt>
            <dd>저장 응답을 받지 못해 결과 확인 필요</dd>
            <dt>다음 행동</dt>
            <dd>같은 작업 키의 처리 결과 조회</dd>
            <dt>완료 조건</dt>
            <dd>한 건만 저장됐고 내용이 승인된 초안과 같음</dd>
          </dl>
        </div>
      </section>
      <section className="section" id="harness-retry">
        <h2>재시도는 “다시 해도 괜찮은가?”부터 묻는다</h2>
        <p>
          읽기와 저장·전송처럼 외부 상태를 바꾸는 작업을 구분해야 합니다. 응답이 늦었다는 사실만으로
          실행 실패를 단정할 수는 없습니다. 가능한 경우 먼저 처리 결과를 조회하고, 같은 의도의
          재시도에는 같은 작업 키를 유지합니다.
        </p>
        <PracticeFigure id="resume-retry" />
        <p>
          <Term id="idempotency">멱등성</Term>은 같은 요청을 반복해도 의도한 효과가 한 번 적용된 것과 같도록 만드는 성질입니다(<ChapterRef id="tool-workflows" />의 requestId).
          키만 같고 내용이 다르면 같은 작업으로 취급하면 안 됩니다. 키와 작업 내용, 대상, 권한을
          연결하고 도구 쪽에서 중복을 처리해야 합니다.
        </p>
        <p>
          원본이나 요청 내용이 바뀌었다면 이전 승인을 그대로 재사용하지 않습니다. 현재 버전을 다시
          확인하고 필요한 승인을 새로 받습니다(<ChapterRef id="harness-permissions" />의 승인 무효화). 기록을 복원하는 일은 권한을 복원하거나 자동 승인하는
          일이 아닙니다.
        </p>
      </section>
      <section className="section" id="harness-verification">
        <h2>완료 조건을 결과로 확인한다</h2>
        <p>
          <Term id="acceptance-criteria">완료 기준</Term>은 “모델이 자신 있어 한다”가 아니라 사용자가 확인할 수 있는 결과여야 합니다.
          공지라면 저장 내용과 중복 여부를 확인하고, 웹 기능이라면 실제 사용자 흐름으로 동작을
          검사합니다.
        </p>
        <p>
          검사하지 못한 부분이 있으면 “검증 완료”로 표시하지 않습니다. 수행한 검사, 결과, 남은
          불확실성을 함께 남겨야 다른 사람이 이어받을 수 있습니다. 테스트 통과도 그 테스트가 다루는
          범위 안의 증거이지 모든 품질을 보장하지는 않습니다.
        </p>
        <ul className="practice-checklist">
          <li>결과물: 필요한 파일·응답·기록이 실제로 존재하는가?</li>
          <li>내용: 목표·형식·출처·수치가 완료 기준에 맞는가?</li>
          <li>부작용: 중복 저장이나 허용하지 않은 변경이 없었는가?</li>
          <li>재현: 무엇을 확인했고 어떤 입력에서 확인했는지 남아 있는가?</li>
        </ul>
      </section>
      <section className="section" id="harness-improvement">
        <h2>실패를 모으면 하네스를 개선할 수 있다</h2>
        <p>
          실패를 모두 “모델이 부족해서”라고 묶지 마세요. 자료를 못 찾은 문제, 잘못된 도구 요청, 실행
          오류, 권한 차단, 결과 검증 실패를 나눠야 고칠 위치가 보입니다.
        </p>
        <PracticeFigure id="failure-fixes" />
        <p>
          에이전트가 읽기 쉬운 문서 지도, 재현 가능한 시작 방법, 간결한 도구 설명, 자동으로 실행할
          수 있는 검사와 로그를 마련합니다. 모델을 바꾸기 전에 환경이나 피드백을 개선하는 것만으로
          도움이 되는지 같은 사례로 비교해 보세요.
        </p>
        <p>
          모델·도구·프롬프트·자료 버전을 고정한 기준안을 만들고, 하네스 변경 뒤 성공률뿐 아니라 중복
          실행, 미검증 완료, 재개 성공, 시간·비용을 함께 확인합니다. 장시간 작업을 처음부터 전부
          자동화하기보다 작은 작업에서 검증한 뒤 범위를 넓힙니다.
        </p>
      </section>
      <AdvancedSection
        id="harness-engineering-advanced"
        title="개발자 심화 · 상태와 외부 효과를 분리하기"
        summary="아래는 실제 서비스 코드가 아니라 설계 순서를 보여주는 의사코드입니다."
      >
        <pre>{`작업 기록 불러오기
현재 자료·권한·버전 확인하기
아직 결과가 확인되지 않은 외부 작업이 있으면:
    같은 작업 키로 처리 결과 조회하기
    결과를 알 수 없으면 확인 대기 또는 안전한 재시도 결정하기
다음 행동 준비하기
검사와 필요한 승인을 통과한 행동만 실행하기
실행 결과와 산출물 확인하기
다음 재개에 필요한 기록 남기기
완료 기준을 검증한 뒤에만 완료 표시하기`}</pre>
        <p>
          단순한 기록 파일과 외부 작업을 하나의 원자적 트랜잭션으로 처리할 수 없는 경우가 많습니다.
          실제 시스템은 영속적인 처리 영수증, 내용에 묶인 멱등성 키, 트랜잭션 또는 outbox 패턴, 결과
          재조회 같은 수단을 조합합니다. 이 실습은 동시 실행·부분 장애·실제 저장장치 내구성을
          재현하지 않습니다.
        </p>
        <p>
          HTTP에서 PUT과 DELETE는 표준상 멱등적인 메서드입니다. “쓰기 요청은 모두 비멱등적”이라고
          외우지 말고, 각 도구가 어떤 효과를 만들고 중복 요청을 어떻게 처리하는지 계약을 확인하세요.
          부가적인 감사 로그가 남는 것과 사용자에게 의도된 효과가 중복되는 것도 구분합니다.
        </p>
      </AdvancedSection>
      <section className="section" id="harness-project">
        <h2>작은 하네스 설계 과제</h2>
        <p>
          “문서 한 개를 읽고 요약 초안을 저장하는 도우미”를 종이에 설계해 보세요. 실제 비공개 문서
          대신 직접 만든 짧은 글로 시작하면 됩니다.
        </p>
        <ol className="practice-checklist">
          <li>목표, 자료, 허용 도구, 승인 지점, 완료 기준을 한 문장씩 쓰기</li>
          <li>읽기 실패, 승인 거절, 저장 응답 유실, 잘못된 저장 내용에 대한 대응 적기</li>
          <li>작업이 끊겼을 때 남겨야 할 기록을 위 예시로 작성하기</li>
          <li>같은 모델 출력으로도 하네스의 검사가 실패를 어떻게 잡는지 설명하기</li>
        </ol>
      </section>
      <Quiz
        chapterId="harness-engineering"
        questions={[
          {
            q: '저장 요청 뒤 응답을 받지 못했습니다. 가장 먼저 고려할 것은?',
            options: [
              '실제 처리 결과가 이미 있는지 확인한다',
              '응답이 없었으니 실패로 보고 새 작업 키로 다시 저장한다',
              '저장 요청은 보냈으니 성공했다고 사용자에게 알린다',
              '같은 작업 키로 확인 없이 곧바로 같은 저장을 다시 보낸다',
            ],
            answer: 0,
            explain:
              '응답 유실과 실행 실패는 다릅니다. 외부 결과를 확인해야 중복을 줄일 수 있습니다.',
            review: { label: '복구 실습', href: 'harness-recovery-lab' },
          },
          {
            q: '체크포인트 파일만 저장하면 중복 실행이 자동으로 방지되나요?',
            options: [
              '그렇다. 기록에 「저장 예정」이 있으면 다시 저장하지 않으면 된다',
              '아니다. 도구 쪽 중복 처리와 실제 결과 확인도 필요하다',
              '그렇다. 체크포인트를 저장 직후마다 남기면 빈틈이 없다',
              '아니다. 다만 모델에게 기록을 읽혀 판단을 맡기면 충분하다',
            ],
            answer: 1,
            explain: '기록을 남기는 일과 실제 저장 사이에서 실패가 생길 수 있습니다. 「저장 예정」만 보고는 저장이 됐는지 알 수 없고, 저장 직후 기록하기 전에 끊길 수도 있습니다. 도구가 같은 작업 키의 중복을 처리하고, 실제 결과를 조회해 확인해야 합니다.',
            review: { label: '안전한 재시도', href: 'harness-retry' },
          },
          {
            q: '“거의 끝났음”보다 좋은 작업 기록은?',
            options: [
              '“저장 단계까지 진행함. 거의 완료”',
              '“AI가 완료라고 말했음”',
              '“저장 요청 후 응답 유실. 작업 키와 실제 저장 결과 확인 필요”',
              '“지금까지의 대화 전체를 그대로 첨부함”',
            ],
            answer: 2,
            explain: '확인된 것과 확인할 것을 구분해야 다음 실행기가 추측하지 않습니다.',
            review: { label: '이어받을 기록', href: 'harness-checkpoint' },
          },
          {
            q: '새 하네스를 평가할 때 무엇을 함께 확인해야 할까요?',
            options: [
              '성공률·부작용·복구·시간·비용과 검증 근거',
              '성공률이 이전보다 올랐는지만',
              '대표 사례 하나에서 끝까지 성공했는지만',
              '모델이 완료라고 보고한 비율만',
            ],
            answer: 0,
            explain:
              '성공 표시만 늘리고 중복 작업이나 비용이 커질 수도 있습니다. 동일한 평가 사례로 비교해야 합니다.',
            review: { label: '하네스 개선', href: 'harness-improvement' },
          },
        ]}
      />
      <section className="section" id="course-closing">
        <h2>코스를 마치며</h2>
        <p>
          트랜지스터의 켜짐과 꺼짐에서 출발해, 실제 업무를 맡기는 하네스 설계까지 왔습니다. 세 단계를 한 줄씩 이으면 이렇습니다.
        </p>
        <div className="card padded">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li>
              <b>원리 (<ChapterRef id="intro" />~<ChapterRef id="local-llm" />)</b> — LLM은 토큰마다 모델 전체를 메모리에서 읽어 행렬 곱을 하고,
              다음 토큰의 확률에서 하나를 뽑습니다. 속도와 비용은 대부분 메모리 읽기와 토큰 수가 정합니다.
            </li>
            <li>
              <b>활용과 검증 (<ChapterRef id="prompt-spec" />~<ChapterRef id="prompt-injection" />)</b> — 결과는 컨텍스트에 무엇을 넣느냐에 달려 있고,
              맞는지는 평가로, 해도 되는지는 모델 바깥의 정책으로 확인합니다.
            </li>
            <li>
              <b>실전 설계 (<ChapterRef id="reliability" />~<ChapterRef id="harness-engineering" />)</b> — 답을 주장 단위로 확인하고, 검색 · 비용 · 지연을 숫자로 재고,
              중단돼도 결과로 완료를 확인하는 실행 구조를 만듭니다.
            </li>
          </ul>
        </div>
        <p>
          다음 걸음으로 <ChapterRef id="local-llm" withTitle /> 장의 방법으로 실제 모델을 띄우고, <ChapterRef id="llm-operations" withTitle /> 장의 최종 과제를 그 모델로 직접 만들어 보세요.
          전체 흐름을 다시 보고 싶다면 <ChapterRef id="intro" withTitle /> 장의 코스 지도로 돌아가면 됩니다.
        </p>
      </section>
      <HarnessPath />
      <HarnessSources />
    </>
  )
}
