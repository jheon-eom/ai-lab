import { HarnessBridge } from '../components/HarnessBridge'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { AgentLoopLab } from '../labs/applied/AgentLoopLab'

export function AgentLoopChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="18b · 활용과 검증 ⑥"
        title="에이전트 루프와 컨텍스트 관리"
        lead="AI가 자료를 찾고, 읽고, 다시 찾아본 뒤 답하는 과정을 살펴봅니다. 여러 번의 판단을 이어 주는 것은 실행 프로그램인 하네스입니다. 참고 자료가 쌓일 때 무엇을 남기고 줄일지도 함께 배웁니다."
      />

      <HarnessBridge focus="loop" />

      <LabShortcut anchor="agent-loop-lab" label="에이전트 루프 실습으로 바로가기" />

      <LearningObjectives
        items={[
          '에이전트 루프를 "모델 호출 → 도구 요청 → 실행 → 결과를 컨텍스트에 붙임 → 다시 호출"의 반복으로 설명하고, 무엇이 루프를 끝내는지 말한다.',
          '호출마다 컨텍스트 전체가 다시 입력된다는 사실에서 윈도우 한계와 캐시 재사용이 나오는 이유를 설명한다.',
          '결과 비우기 · 요약 압축 · 서브에이전트 위임이 각각 얻는 것과 잃는 것을 비교해 작업에 맞게 고른다.',
        ]}
      />

      <ChapterTerms ids={['harness', 'agent-loop', 'prompt-caching', 'compaction', 'subagent']} />

      <section id="agent-loop-intro" className="section">
        <h2>루프를 도는 것은 모델이 아니라 하네스다</h2>
        <p>
          앞 장(<ChapterRef id="tool-workflows" />)에서 <Term id="tool-call">도구 호출</Term>은 모델의 "요청"이고 실행은 별도 프로그램이 한다는 것을 봤습니다.
          그 프로그램이 <ChapterRef id="harness-basics" />에서 본 <Term id="harness">하네스</Term>입니다. 모델은 입력을 받아 출력 하나(글 또는 도구 요청)를 내면 그걸로 끝입니다.
          "찾아보고, 읽고, 다시 찾아보고, 답한다"처럼 여러 단계가 이어지는 것은 하네스가 모델을 <b>반복해서 호출</b>하기 때문입니다.
          이 반복이 <Term id="agent-loop">에이전트 루프</Term>입니다.
        </p>
        <LoopCycleDiagram />
        <ol style={{ margin: '6px 0 8px', paddingLeft: 20, lineHeight: 1.75 }}>
          <li><b>컨텍스트 조립.</b> <Term id="system-prompt">시스템 프롬프트</Term>, 도구 정의, 사용자 요청, 지금까지의 기록을 한 줄로 이어 붙입니다.</li>
          <li><b>모델 호출.</b> 모델이 그 전체를 읽고 출력 하나를 냅니다.</li>
          <li><b>출력 확인.</b> 도구 요청이면 하네스가 인자를 검증하고 실행합니다. 도구 요청이 없으면 그것이 답이고 루프가 끝납니다.</li>
          <li><b>결과 붙이기.</b> 모델의 요청과 실행 결과를 컨텍스트 끝에 붙이고 2번으로 돌아갑니다.</li>
        </ol>
        <div className="callout">
          <b>루프를 끝내는 것.</b> 모델이 도구 없이 답하는 경우 말고도, 하네스는 호출 수·시간·비용 상한, 사용자의 중단,
          컨텍스트 윈도우 초과로 루프를 멈춥니다. 종료 조건을 하네스가 쥐고 있어야 "끝나지 않는 루프"가 생기지 않습니다.
        </div>
        <p>
          같은 모델이라도 하네스가 컨텍스트를 어떻게 조립하고 어떤 도구를 주고 언제 멈추느냐에 따라 결과가 달라질 수 있습니다.
          이 장은 그중 <b>컨텍스트</b>에 집중합니다. 무엇을 실행해도 되는지(권한)는 다음 장(<ChapterRef id="harness-permissions" />)에서 다룹니다.
        </p>
      </section>

      <section id="agent-loop-context" className="section">
        <h2>다음 판단에 필요한 자료를 다시 준비한다</h2>
        <p>
          다음 모델 호출에서 무엇을 참고할지는 하네스가 준비합니다. 이전 대화, 도구 결과, 필요한 문서를
          <b>이번 판단에 사용할 컨텍스트</b>로 구성합니다. 모든 기록을 반드시 그대로 보내야 하는 것은 아니며,
          필요한 부분을 선택하거나 검색·요약할 수도 있습니다. 세션을 관리하는 API는 이 처리를 서버 쪽에서 도울 수 있습니다.
          기록을 전부 계속 붙이는 전략에서는 다음 문제가 커집니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>문제 1 · 윈도우 한계</div>
            <div className="dim" style={{ fontSize: 13 }}>
              <Term id="context">컨텍스트 윈도우</Term>는 유한하고, 입력과 모델의 출력이 그 안을 나눠 씁니다.
              그래서 출력 몫을 뺀 만큼만 입력으로 보낼 수 있습니다. 기록이 그 한도를 넘으면 다음 호출을 보낼 수 없습니다.
              열 번째 문서를 읽은 직후, 정작 답을 쓸 차례에 멈출 수 있습니다.
            </div>
          </div>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>문제 2 · 반복 비용</div>
            <div className="dim" style={{ fontSize: 13 }}>
              첫 턴에 읽은 문서는 그 뒤 모든 호출에 다시 입력됩니다. 10턴짜리 작업이면 같은 문서를 열 번 처리하는 셈이라,
              비용과 지연이 턴 수에 비례하는 것보다 빠르게 늡니다.
            </div>
          </div>
        </div>
        <p>
          두 번째 문제를 줄이는 장치가 <Term id="prompt-caching">프롬프트 캐싱</Term>입니다.
          어텐션은 앞쪽 토큰만 보므로(<ChapterRef id="attention" />의 미래 가리기), 입력의 <b>앞부분의 토큰이 이전 호출과 같고 캐시 사용 조건을 만족하면</b> 그 구간에 대해
          미리 계산해 둔 값(<Term id="kv-cache">KV 캐시</Term>와 같은 종류)을 다시 쓸 수 있습니다. <ChapterRef id="full" />에서 한 응답 안에서 K, V를 다시 쓰던 것을, 여러 호출 사이로 넓힌 셈입니다.
          앞부분이 바뀌면 이후 구간의 재사용이 줄어들 수 있습니다. 실제 최소 길이·유효 기간·과금은 모델과 서비스마다 다릅니다.
        </p>
        <div className="callout">
          <b>그래서 하네스는 앞을 고정하고 뒤에만 붙입니다.</b> 시스템 프롬프트와 도구 정의는 바꾸지 않고, 새 내용은 끝에 추가합니다.
          시스템 프롬프트 맨 앞에 현재 시각처럼 매번 달라지는 값을 넣으면 캐시 재사용에 불리할 수 있습니다.
          캐싱은 비용과 지연을 줄일 뿐 <b>윈도우를 넓히지는 않습니다</b>. 재사용되는 구간도 윈도우는 그대로 차지합니다.
        </div>
        <p>
          <b>도구 정의도 컨텍스트입니다.</b> 도구마다 이름·설명·<Term id="tool-schema">스키마</Term>가 매 호출에 들어갑니다.
          MCP(Model Context Protocol) 같은 공개 규격 덕분에 외부 도구를 연결하기는 쉬워졌지만, 연결한 도구의 정의는 여전히 윈도우를 씁니다.
          도구를 많이 붙일수록 작업을 시작하기도 전에 쓰는 양이 늘어나므로, 필요한 도구만 주거나 필요할 때 불러오는 방식을 씁니다.
        </p>
      </section>

      <section id="agent-loop-strategies" className="section">
        <h2>윈도우가 차면: 세 가지 대응과 그 대가</h2>
        <p>
          기록을 줄이는 방법은 여럿이지만 공짜는 없습니다. 줄인다는 것은 모델이 다음 호출에서 <b>못 보게 되는 것</b>이 생긴다는 뜻입니다.
        </p>
        <div className="card padded">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li>
              <b>오래된 도구 결과 비우기</b> — 최근 몇 개만 남기고 예전 결과를 짧은 자리 표시로 바꿉니다.
              모델 호출이 늘지 않아 가장 가볍습니다. 대신 비운 내용은 다시 읽기 전에는 없고, 중간이 바뀌므로 그 뒤 구간의 캐시가 끊깁니다.
            </li>
            <li>
              <b><Term id="compaction">요약 압축(컴팩션)</Term></b> — 지금까지의 기록을 모델에게 요약시키고, 기록을 그 요약으로 바꿉니다.
              흐름은 남지만 요약을 쓰는 호출이 한 번 더 들고, <b>요약에 없는 내용은 사라집니다</b>. 정확한 숫자·이름·경로가 특히 잘 빠집니다.
            </li>
            <li>
              <b><Term id="subagent">서브에이전트 위임</Term></b> — 일부 작업을 별도의 컨텍스트에서 돌리고 보고서만 받습니다.
              탐색하느라 읽은 긴 결과가 메인 컨텍스트에 들어오지 않습니다. 대신 전체 처리량은 늘고, 메인은 보고서에 적힌 것만 압니다.
            </li>
          </ul>
        </div>
        <div className="callout">
          <b>컨텍스트 밖에 적어 두기.</b> 실제 하네스는 여기에 더해, 진행 상황이나 결정 사항을 파일·메모에 적어 두고 필요할 때 다시 읽게 합니다.
          컨텍스트는 지워져도 파일은 남기 때문입니다. 이 실습은 이 방법을 재생하지 않습니다.
        </div>
      </section>

      <section id="agent-loop-lab" className="section">
        <h2>실습 · 4개 시나리오 × 4개 전략으로 루프 돌려 보기</h2>
        <p>
          같은 팀 문서 도우미가 도구를 여러 번 불러 답을 만듭니다. 모델의 요청 순서와 요약·보고서의 내용은 <b>사전 작성 예시</b>이고,
          호출마다 컨텍스트가 얼마나 찼는지·얼마나 재사용됐는지·필요한 사실이 남아 있는지는 브라우저에서 <b>실제 코드</b>로 계산합니다.
          한 스텝이 모델 호출 1회입니다. 진행하기 전에 먼저 예측해 보세요.
        </p>
        <ol style={{ margin: '6px 0 8px', paddingLeft: 20, lineHeight: 1.75 }}>
          <li><b>짧은 작업</b>에서는 네 전략의 결과가 같습니까, 다릅니까?</li>
          <li><b>긴 조사</b>를 그대로 이어 붙이면 몇 번째 호출에서 멈춥니까?</li>
          <li>두 <b>수치 비교</b> 시나리오는 읽는 순서만 다릅니다. 통하는 전략이 왜 서로 달라집니까?</li>
        </ol>
        <AgentLoopLab />
      </section>

      <section id="agent-loop-limits" className="section">
        <h2>실패 사례와 한계</h2>
        <div className="callout warn">
          <b>흔한 오해.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
            <li>
              <b>"루프가 정상 종료했으니 답도 맞다"</b> — 필요한 사실이 컨텍스트에서 빠진 채로도 모델은 답을 내고, 하네스에는 정상 종료로 보입니다.
              실습의 "답변 완료 · 사실 누락"이 그 경우입니다. 결과는 <Term id="eval-set">평가 세트</Term>나 별도 검증 단계로 따로 확인해야 합니다.
            </li>
            <li>
              <b>"윈도우가 큰 모델을 쓰면 관리가 필요 없다"</b> — 윈도우가 커도 매 호출의 비용과 지연은 길이를 따라 늡니다.
              무관한 기록이 많이 쌓이면 필요한 내용을 놓치는 일도 생깁니다. 큰 윈도우는 한계를 늦출 뿐입니다.
            </li>
            <li>
              <b>"요약해도 정보는 그대로다"</b> — 요약은 손실 압축입니다. 무엇을 반드시 남길지(숫자·결정·열린 문제)를 요약 지침에 적지 않으면 빠집니다.
            </li>
            <li>
              <b>"서브에이전트를 쓰면 싸진다"</b> — 서브에이전트도 자기 시스템 프롬프트와 도구 정의를 다시 읽으므로 전체 처리량은 대개 늡니다.
              목적은 절약이 아니라 메인 컨텍스트를 긴 탐색 결과로부터 <b>분리</b>하는 것입니다.
            </li>
          </ul>
        </div>
        <p>
          이 실습은 학습용 축소 모형입니다. 길이는 문자 수로 세었고, 사실은 "그것을 담은 항목이 컨텍스트에 있을 때만 쓸 수 있다"고 단순화했습니다.
          실제 모델은 비운 문서를 다시 읽어 올 수 있고, 그만큼 턴이 늘어납니다. 요약과 보고서의 품질도 지침에 따라 달라집니다.
          다만 <b>"다음 판단에 필요한 자료를 다시 준비한다"</b>, <b>"줄이면 무언가를 잃는다"</b>, <b>"정상 종료와 올바른 답은 별개다"</b>는 어느 규모에서도 같습니다.
        </p>
        <p>
          루프가 스스로 여러 단계를 이어 갈수록, 잘못된 요청 하나가 미치는 범위도 커집니다.
          다음 장(<ChapterRef id="harness-permissions" />)에서는 모델이 무엇을 요청하든 하네스가 실행 여부를 정책으로 결정하는 방법을 다룹니다.
        </p>
      </section>

      <Quiz
        chapterId="agent-loop"
        questions={[
          {
            q: '에이전트가 5번째 호출에서 1번째 턴에 읽은 문서 내용을 "기억"하고 있습니다. 이 기억은 어디에 있나요?',
            options: [
              '모델의 가중치가 앞 호출들을 거치며 조금씩 갱신되어 있다',
              '하네스가 지금까지의 기록을 컨텍스트에 담아 호출마다 다시 입력한다',
              '모델 서버가 대화 내용을 가중치와 별도의 기억 장치에 학습해 둔다',
              '도구가 이전 실행 결과를 보관했다가 모델에게 직접 전달한다',
            ],
            answer: 1,
            explain:
              '추론 중에는 가중치가 바뀌지 않고, 호출은 서로 독립입니다. 이전 내용이 이어지는 것은 하네스가 기록 전체를 다시 입력하기 때문입니다. 그래서 컨텍스트에서 지워진 내용은 모델이 더 이상 볼 수 없습니다.',
            review: { label: '다음 판단에 필요한 자료를 다시 준비한다', href: 'agent-loop-context' },
          },
          {
            q: '시스템 프롬프트 맨 앞에 "현재 시각(초 단위)"을 넣었더니 같은 작업의 비용이 크게 올랐습니다. 가장 그럴듯한 이유는?',
            options: [
              '시각 문자열만큼 입력이 길어져 컨텍스트 윈도우를 넘겼다',
              '모델이 시각을 확인하느라 도구를 더 많이 호출했다',
              '맨 앞이 매번 달라져, 그 뒤 전체가 캐시 없이 처리됐다',
              '시각이 바뀔 때마다 하네스가 요약 압축을 다시 실행했다',
            ],
            answer: 2,
            explain:
              '캐시 재사용은 앞부분이 직전 호출과 같을 때만 됩니다. 맨 앞이 바뀌면 그 뒤가 전부 달라진 입력으로 취급됩니다. 매번 바뀌는 값은 고정된 앞부분 뒤쪽에 둡니다.',
            review: { label: '다음 판단에 필요한 자료를 다시 준비한다 · 캐시', href: 'agent-loop-context' },
          },
          {
            q: '수치 비교 작업을 요약 압축 전략으로 돌렸더니 루프는 정상 종료했지만 답에 정확한 숫자가 빠졌습니다. 가장 적절한 대응은?',
            options: [
              '루프가 정상 종료했으므로 답을 그대로 신뢰한다',
              '요약을 더 짧게 만들어 윈도우 여유를 더 확보한다',
              'temperature를 낮춰 숫자를 더 정확하게 말하게 한다',
              '보존할 수치를 요약 지침에 적거나 원문을 남기고, 결과를 따로 검증한다',
            ],
            answer: 3,
            explain:
              '숫자가 요약에서 빠졌다면 모델은 그 숫자를 볼 수 없습니다. 샘플링 설정으로 없는 정보를 되살릴 수는 없습니다. 무엇을 남길지 정하고, 정상 종료와 별개로 답을 검증해야 합니다.',
            review: { label: '실습 · 수치 비교 시나리오', href: 'agent-loop-lab' },
          },
          {
            q: '긴 탐색 구간을 서브에이전트에 위임하는 주된 목적은?',
            options: [
              '모델 호출 수를 줄여 전체 처리량을 낮추기 위해',
              '탐색 중 읽은 긴 결과가 메인 컨텍스트를 채우지 않게 분리하기 위해',
              '서브에이전트의 컨텍스트에는 윈도우 한계가 없기 때문에',
              '보고서에 탐색한 원문이 모두 그대로 담겨 돌아오기 때문에',
            ],
            answer: 1,
            explain:
              '서브에이전트는 자기 컨텍스트에서 탐색하고 보고서만 돌려줍니다. 전체 처리량은 대개 늘고, 메인은 보고서에 적힌 것만 압니다. 그래서 무엇을 위임하고 보고서에 무엇을 담게 할지가 중요합니다.',
            review: { label: '윈도우가 차면: 세 가지 대응', href: 'agent-loop-strategies' },
          },
        ]}
      />
    </>
  )
}

/** 루프 한 바퀴. 본문의 번호 목록(1~4)이 같은 내용을 글로 담는다. */
function LoopCycleDiagram() {
  const box = { fill: '#040907', stroke: 'var(--border-strong)' }
  return (
    <div className="loop-cycle hscroll-inner">
      <svg viewBox="0 0 760 210" role="img" aria-label="에이전트 루프 한 바퀴: 컨텍스트 조립, 모델 호출, 도구 요청이면 하네스가 실행하고 결과를 컨텍스트 끝에 붙여 다시 호출, 도구 요청이 없으면 답변하고 종료">
        <defs>
          <marker id="loop-cycle-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#b6bfc4" />
          </marker>
          <marker id="loop-cycle-arr-accent" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#00ffb0" />
          </marker>
        </defs>

        {/* 윗줄: 조립 → 호출 → 판단 → 종료 */}
        <rect x={10} y={20} width={150} height={54} rx={8} {...box} />
        <text x={85} y={43} fill="var(--text)" fontSize="13" textAnchor="middle">① 컨텍스트 조립</text>
        <text x={85} y={61} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">하네스</text>

        <rect x={205} y={20} width={150} height={54} rx={8} fill="#040907" stroke="#b8b2fc" />
        <text x={280} y={43} fill="var(--text)" fontSize="13" textAnchor="middle">② 모델 호출</text>
        <text x={280} y={61} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">전체를 읽고 출력 1개</text>

        <rect x={400} y={20} width={150} height={54} rx={8} {...box} />
        <text x={475} y={43} fill="var(--text)" fontSize="13" textAnchor="middle">③ 도구 요청인가?</text>
        <text x={475} y={61} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">하네스가 확인</text>

        <rect x={610} y={20} width={140} height={54} rx={8} fill="#050a08" stroke="#00ffb0" />
        <text x={680} y={43} fill="var(--text)" fontSize="13" textAnchor="middle">답변 · 루프 종료</text>
        <text x={680} y={61} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">도구 요청 없음</text>

        <line x1={160} y1={47} x2={203} y2={47} stroke="#b6bfc4" strokeWidth={1.6} markerEnd="url(#loop-cycle-arr)" />
        <line x1={355} y1={47} x2={398} y2={47} stroke="#b6bfc4" strokeWidth={1.6} markerEnd="url(#loop-cycle-arr)" />
        <line x1={550} y1={47} x2={608} y2={47} stroke="#00ffb0" strokeWidth={1.6} markerEnd="url(#loop-cycle-arr-accent)" />
        <text x={579} y={39} fill="#00ffb0" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">아니오</text>

        {/* 아랫줄: 실행 → 붙이기 → 다시 호출 */}
        <rect x={400} y={136} width={150} height={54} rx={8} {...box} />
        <text x={475} y={159} fill="var(--text)" fontSize="13" textAnchor="middle">검증 · 실행</text>
        <text x={475} y={177} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">하네스 (앞 장)</text>

        <rect x={205} y={136} width={150} height={54} rx={8} {...box} />
        <text x={280} y={159} fill="var(--text)" fontSize="13" textAnchor="middle">④ 결과를 끝에 붙임</text>
        <text x={280} y={177} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">컨텍스트가 길어진다</text>

        <line x1={475} y1={74} x2={475} y2={134} stroke="#b6bfc4" strokeWidth={1.6} markerEnd="url(#loop-cycle-arr)" />
        <text x={483} y={108} fill="var(--text-dim)" fontSize="10" fontFamily="ui-monospace">예</text>
        <line x1={400} y1={163} x2={357} y2={163} stroke="#b6bfc4" strokeWidth={1.6} markerEnd="url(#loop-cycle-arr)" />
        <line x1={280} y1={136} x2={280} y2={76} stroke="#b6bfc4" strokeWidth={1.6} markerEnd="url(#loop-cycle-arr)" />
        <text x={288} y={108} fill="var(--text-dim)" fontSize="10" fontFamily="ui-monospace">다시 호출</text>
      </svg>
    </div>
  )
}
