import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

export function TransformerChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="08 · 신경망"
        title="트랜스포머: LLM의 뼈대"
        lead="GPT 같은 LLM은 같은 블록(트랜스포머 블록)을 수십 번 쌓은 구조입니다. 블록 하나는 '다른 토큰의 정보를 가져오는 부분(어텐션)'과 '토큰 하나를 놓고 가공하는 부분(FFN)' 두 개로 되어 있습니다. 이 장은 전체 지도이고, 각 부분은 이어지는 다섯 장에서 하나씩 다룹니다."
      />

      <LabShortcut anchor="transformer-diagram" label="직접 살펴보기" />

      <LearningObjectives items={[
        '트랜스포머의 한 블록이 어텐션과 FFN(MLP) 두 부분으로 이루어짐을 말할 수 있다.',
        '"글자 → 토큰 번호 → 벡터 → 블록 × N → 후보 점수 → 하나 뽑기"의 전체 흐름을 그림 없이도 나열할 수 있다.',
        '층 수와 벡터 크기(d)가 커지면 모델 크기가 어떻게 커지는지 감을 잡는다.',
        '(심화) residual · LayerNorm이 왜 필요한지, 텐서 shape이 어떻게 이동하는지 이해한다.',
      ]} />

      <ChapterTerms ids={['attention', 'residual', 'normalization', 'parameter', 'context']} />

      <section id="transformer-diagram" className="section">
        <h2>1) 전체 흐름과 블록 다이어그램</h2>
        <p>
          LLM이 하는 일은 하나입니다. <b>지금까지의 글을 받아, 다음에 올 토큰 하나를 고르는 것</b>입니다.
          긴 답변은 이 일을 반복해서 만듭니다. 한 번의 과정은 다음과 같고, 아래 그림이 이것을 위에서 아래로 그린 것입니다.
        </p>
        <ol style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li><b>글을 토큰으로 자르고 번호를 붙입니다.</b> 토큰은 단어나 단어 조각입니다. (① 토크나이저 장)</li>
          <li><b>번호마다 벡터를 꺼냅니다.</b> 벡터는 숫자 수천 개의 묶음이고, 이후의 계산은 모두 이 숫자들로 합니다. (② 임베딩 장)</li>
          <li><b>벡터들이 블록을 차례로 통과합니다.</b> 블록마다 어텐션이 다른 토큰의 정보를 가져오고, FFN이 그것을 가공합니다. (③ 어텐션 · ④ MLP 장)</li>
          <li><b>마지막 벡터로 모든 후보 토큰에 점수를 매기고, 하나를 뽑습니다.</b> (⑤ 로짓과 샘플링 장)</li>
          <li><b>뽑은 토큰을 글 끝에 붙이고 1번으로 돌아갑니다.</b></li>
        </ol>
        <p>
          그림의 LayerNorm과 residual은 블록을 깊게 쌓아도 계산이 안정되게 돕는 장치입니다. 지금은 넘어가도 되고, 아래 심화에서 다룹니다.
        </p>
        <div className="card padded">
          <TransformerDiagram />
        </div>
        <p className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          그림 속 낯선 이름 몇 개만 짚고 갑니다. <Term id="residual">residual</Term>은 서브층의 결과를 입력에 <b>더해 주는</b> 지름길이고,
          LayerNorm은 벡터의 크기를 맞추는 <Term id="normalization">정규화</Term>입니다 — 둘 다 깊은 스택을 학습 가능하게 하는 장치로, 아래 심화에서 다룹니다.
          마지막 Linear가 내는 어휘 크기만큼의 점수가 <Term id="logits">로짓</Term>, 이를 확률로 바꾸는 것이 <Term id="softmax">softmax</Term>입니다(<ChapterRef id="sampling" />).
          위치 정보는 모델에 따라 임베딩에 더하기도 하고 어텐션 안에서 넣기도 합니다(<ChapterRef id="embedding" />).
        </p>
      </section>

      <section id="transformer-sublayers" className="section">
        <h2>2) 블록 안의 두 부분</h2>
        <div className="grid-2">
          <div className="card">
            <div className="chip accent" style={{ marginBottom: 8 }}>어텐션 (Attention)</div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>토큰끼리 정보 섞기</div>
            <div className="dim" style={{ fontSize: 13 }}>
              각 토큰이 앞에 있는 다른 토큰들을 둘러보고, 도움이 되는 정보를 가져옵니다.
              "그것"이 무엇을 가리키는지처럼 문맥에 달린 것을 여기서 해결합니다.
              누구를 얼마나 볼지는 저장된 값이 아니라 <b>문장이 들어올 때마다 새로 계산</b>됩니다.
            </div>
          </div>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>FFN (MLP)</div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>토큰별로 생각하기</div>
            <div className="dim" style={{ fontSize: 13 }}>
              어텐션이 모아 준 정보를 토큰 하나씩 따로 가공합니다. 벡터를 넓게 펼쳤다가 다시 접는 계산입니다.
              LLM 파라미터의 <b>대부분(2/3 안팎)</b>이 여기에 있습니다.
            </div>
          </div>
        </div>
        <div className="callout">
          <b>컨텍스트 윈도우와 어텐션은 같은 말이 아닙니다.</b>
          <b> 컨텍스트 윈도우</b>는 모델이 <b>한 번에 볼 수 있는 최대 토큰 수</b>(예: 8천, 12만 8천)로,
          모델을 만들 때 정해지는 <b>상한</b>입니다. <b>어텐션</b>은 그 윈도우 안에 들어온 토큰들 사이에서
          <b> 정보를 주고받는 계산</b>입니다. 어텐션이 윈도우를 만드는 것이 아니라, 윈도우 안에서 어텐션이 돌아갑니다.
        </div>
      </section>

      <section id="transformer-scale" className="section">
        <h2>3) 스케일 감각</h2>
        <p>
          카드의 숫자는 이렇게 읽습니다. <b>층 수</b>는 블록을 몇 번 쌓았는지, <b>벡터 크기 d</b>는 토큰 하나를 나타내는 벡터에 숫자가 몇 개 들었는지,
          <b> 어텐션 헤드</b>는 한 블록에서 어텐션을 몇 벌 동시에 돌리는지입니다. 오른쪽 위는 파라미터(가중치) 수로, M은 백만, B는 10억입니다.
        </p>
        <p>
          블록 하나의 파라미터 수는 대략 d × d에 비례합니다. 그래서 d가 2배면 블록 하나가 4배가 되고, 거기에 층 수가 곱해집니다.
          모델 크기를 키우는 것은 주로 이 두 숫자입니다. 어텐션 헤드 수는 d를 나눠 쓰는 방식이라, 헤드 수를 바꿔도 파라미터 수는 그대로입니다.
        </p>
        <p>
          조금 더 구체적으로 어림하면, 교과서 구조에서 블록 하나는 어텐션 4 × d × d와 FFN 8 × d × d를 합한 <b>약 12 × d × d개</b>입니다.
          전체는 <b>층 수 × 12 × d × d</b>에 임베딩 표(어휘 수 × d)를 더한 값입니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> GPT-2 Small(12층, d = 768)에 위 어림식 "층 수 × 12·d²"를 넣으면 실제 124M 가운데 얼마쯤이 나올까요?
          아래 카드의 "어림" 값으로 확인해 보세요.
        </div>
        <div className="grid-2">
          <ModelCard name="GPT-2 Small" layers={12} d={768} heads={12} params="124M" />
          <ModelCard name="GPT-3 175B" layers={96} d={12288} heads={96} params="175B" />
          <ModelCard name="Llama 3 8B" layers={32} d={4096} heads={32} params="8B" />
          <ModelCard name="Llama 3 70B" layers={80} d={8192} heads={64} params="70B" />
        </div>
        <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
          <p style={{ margin: '8px 0 0' }}>
            GPT-2 Small은 12 × 12 × 768² ≈ 85M이 나오고, 나머지 대부분은 임베딩 표(50,257 × 768 ≈ 39M)입니다. 작은 모델일수록 임베딩 몫이 큽니다.
            다른 카드에서 어림과 실제가 조금씩 다른 것도 임베딩 표와 구조 차이(FFN 폭, K·V 행렬 크기 등) 때문입니다.
          </p>
        </details>
      </section>

      <Quiz
        chapterId="transformer"
        questions={[
          {
            q: '트랜스포머 한 블록의 두 서브층은?',
            options: [
              '토크나이저 + 임베딩',
              '어텐션 + FFN(MLP)',
              '어텐션 + 샘플링',
              '임베딩 + softmax',
            ],
            answer: 1,
            explain: '한 블록은 문맥을 섞는 어텐션과, 토큰별로 가공하는 FFN(MLP)으로 이루어져요. 토크나이저·임베딩은 블록에 들어가기 전, softmax·샘플링은 블록을 모두 지난 뒤의 단계입니다.',
            review: { label: '전체 흐름과 블록 다이어그램', href: 'transformer-diagram' },
          },
          {
            q: '"어텐션"과 "컨텍스트 윈도우"의 관계로 가장 알맞은 것은?',
            options: [
              '둘은 같은 것을 가리키는 말로, 모델이 한 번에 보는 토큰 범위를 뜻한다',
              '어텐션 연산이 문장마다 컨텍스트 윈도우의 크기를 새로 정한다',
              '컨텍스트 윈도우는 한 번에 볼 수 있는 최대 토큰 수, 어텐션은 그 안에서 토큰 정보를 섞는 연산이다',
              '컨텍스트 윈도우는 어텐션이 실제로 높은 점수를 준 토큰들의 개수를 뜻한다',
            ],
            answer: 2,
            explain: '윈도우는 상한, 어텐션은 그 상한 안에서 매 스텝 정보를 섞는 연산입니다.',
            review: { label: '블록 안의 두 부분', href: 'transformer-sublayers' },
          },
          {
            q: 'Llama 3 70B(층 수 80, d_model 8192, 헤드 64)와 GPT-3 175B(층 96, d 12288, 헤드 96)를 비교했을 때, 파라미터 수 차이(약 2.5배)를 만드는 가장 큰 요인은?',
            options: [
              '어휘(vocab) 크기 차이로 생기는 임베딩 표의 증가',
              '층 수와 벡터 크기 d가 함께 커진 것 (블록 하나는 d × d에 비례하고, 거기에 층 수가 곱해짐)',
              '어텐션 헤드 수가 64개에서 96개로 늘어난 것',
              '컨텍스트 윈도우(한 번에 보는 토큰 수)의 증가',
            ],
            answer: 1,
            explain: '한 층의 가중치는 대략 d²에 비례하고 층 수가 곱해집니다: (96 ÷ 80) × (12288 ÷ 8192)² = 1.2 × 2.25 = 2.7배로, 실제 차이와 비슷해요. 헤드 수는 d를 나눠 쓰는 방식이라 파라미터 수를 바꾸지 않습니다.',
            review: { label: '스케일 감각', href: 'transformer-scale' },
          },
        ]}
      />

      <p className="dim" style={{ fontSize: 13, marginTop: 32 }}>
        아래 심화 두 개는 학습과 역전파, 어텐션·MLP 장을 읽은 뒤 다시 와도 됩니다. 이 장을 마치는 데 꼭 필요하지는 않습니다.
      </p>

      <AdvancedSection
        title="왜 residual · normalize가 있나"
        summary="깊은 스택을 학습 가능하게 만드는 두 장치. 앞의 학습과 역전파 장에서 본 기울기 흐름을 떠올리며 읽으세요."
        prereq="학습과 역전파 장의 '여러 미분이 곱해진다'를 기억하면 '기울기 소실/폭발'이 자연스럽게 읽힙니다."
      >
        <section className="section">
          <p>
            블록을 수십 번 쌓으면 <b>기울기가 사라지거나 폭발</b>합니다. 그래서 각 서브층 결과를 <b>원 입력에 더하고</b>(<Term id="residual">residual</Term>),
            <b> LayerNorm</b> 같은 <Term id="normalization">정규화</Term>로 스케일을 안정화합니다. 이 두 장치가 없으면 100층짜리 트랜스포머는 학습이 안 됩니다.
          </p>
          <ResidualDiagram />
          <NormDemo />
        </section>
      </AdvancedSection>

      <AdvancedSection
        title="텐서 차원 추적 — 한 층을 관통하는 shape"
        summary="B(배치), T(시퀀스), d_model, H(헤드), d_head가 언제 어떻게 나뉘고 합쳐지는지 한 예제에서 따라가봅니다."
        prereq="어텐션 · MLP 챕터를 한 번 훑고 오면 각 단계의 이름이 익숙합니다."
      >
        <section className="section">
          <p>
            트랜스포머 코드를 읽을 때 헷갈리는 대부분은 <b>텐서 shape</b>입니다. 아래 슬라이더로 값을 바꿔가며
            한 층을 관통하는 shape 변화를 확인해 보세요. 표에 나오는 Q·K·V, 헤드, prefill/decode는 <ChapterRef id="attention" />(어텐션)에서 다루는 이름입니다.
          </p>
          <div className="callout">
            <b>먼저 예측해 보세요.</b> 헤드 수 H를 8에서 16으로 올리면, 헤드를 다시 합친 뒤의 shape <span className="mono">[B, T, d_model]</span>은 달라질까요?
            슬라이더를 옮겨 "concat heads" 행을 확인해 보세요.
          </div>
          <TensorShapeTracker />
          <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
            <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
            <p style={{ margin: '8px 0 0' }}>
              달라지지 않습니다. d_head만 절반(기본값에서 64 ÷ 8 = 8 → 64 ÷ 16 = 4)이 되고, 헤드를 합치면 다시 d_model = 64입니다.
              헤드 수가 파라미터 수를 바꾸지 않는 이유와 같습니다.
            </p>
          </details>
        </section>
      </AdvancedSection>
    </>
  )
}

function ResidualDiagram() {
  const W = 700
  const H = 404

  return (
    <div className="card padded">
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Pre-Norm Transformer Block (Llama 계열)</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        입력이 서브층을 <b>건너뛰는 지름길(residual)</b>과 서브층을 통과하는 길로 나뉘고, 마지막에 <b>더해집니다</b>.
        기울기가 서브층을 우회해서 흐를 수 있어 깊은 스택도 학습이 가능해져요.
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="잔차 연결: 두 서브층 각각의 출력을 그 입력에 더하는 경로" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 600, width: '100%', maxWidth: 800 }}>
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#b6bfc4" />
            </marker>
            <marker id="arrowAccent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#00ffb0" />
            </marker>
          </defs>
  
          {/* input */}
          <rect x={W / 2 - 60} y={16} width={120} height={30} rx={6} fill="#040907" stroke="#b8b2fc" />
          <text x={W / 2} y={36} textAnchor="middle" fill="#bbaffd" fontSize="12">x</text>
  
          {/* main vertical */}
          <line x1={W / 2} y1={46} x2={W / 2} y2={80} stroke="#b6bfc4" strokeWidth="1.5" markerEnd="url(#arrow)" />
  
          {/* fork point */}
          <circle cx={W / 2} cy={82} r="4" fill="#b6bfc4" />
  
          {/* skip connection (right side, curved) */}
          <path
            d={`M ${W / 2} 82 C ${W - 60} 82, ${W - 60} 210, ${W / 2 + 18} 210`}
            fill="none" stroke="#00ffb0" strokeWidth="2" strokeDasharray="6 4"
            markerEnd="url(#arrowAccent)"
          />
          <text x={W - 100} y={130} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
            skip (identity)
          </text>
          <text x={W - 100} y={144} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
            → x 그대로
          </text>
  
          {/* left path: LayerNorm → Attention */}
          <line x1={W / 2} y1={82} x2={W / 2} y2={100} stroke="#b6bfc4" strokeWidth="1.5" />
          <rect x={W / 2 - 90} y={100} width={180} height={30} rx={6} fill="#040907" stroke="#1a4434" />
          <text x={W / 2} y={120} textAnchor="middle" fill="#d9e2e7" fontSize="12">
            LayerNorm / RMSNorm
          </text>
  
          <line x1={W / 2} y1={130} x2={W / 2} y2={150} stroke="#b6bfc4" strokeWidth="1.5" markerEnd="url(#arrow)" />
  
          <rect x={W / 2 - 90} y={150} width={180} height={34} rx={6} fill="#050a08" stroke="#00ffb0" />
          <text x={W / 2} y={172} textAnchor="middle" fill="#00ffb0" fontSize="13" fontWeight="700">
            Attention
          </text>
  
          {/* add */}
          <line x1={W / 2} y1={184} x2={W / 2} y2={200} stroke="#b6bfc4" strokeWidth="1.5" />
          <circle cx={W / 2} cy={210} r="14" fill="#040907" stroke="#00ffb0" strokeWidth="2" />
          <text x={W / 2} y={215} textAnchor="middle" fill="#00ffb0" fontSize="18" fontWeight="700">+</text>
  
          {/* -> second block */}
          <line x1={W / 2} y1={224} x2={W / 2} y2={240} stroke="#b6bfc4" strokeWidth="1.5" markerEnd="url(#arrow)" />
  
          {/* fork 2 */}
          <circle cx={W / 2} cy={242} r="4" fill="#b6bfc4" />
          <path
            d={`M ${W / 2} 242 C 60 242, 60 366, ${W / 2 - 18} 366`}
            fill="none" stroke="#00ffb0" strokeWidth="2" strokeDasharray="6 4"
            markerEnd="url(#arrowAccent)"
          />
          <text x={40} y={300} fill="#00ffb0" fontSize="11" fontFamily="ui-monospace">
            skip
          </text>
  
          {/* second sub-layer: FFN */}
          <line x1={W / 2} y1={242} x2={W / 2} y2={260} stroke="#b6bfc4" strokeWidth="1.5" />
          <rect x={W / 2 - 90} y={260} width={180} height={30} rx={6} fill="#040907" stroke="#1a4434" />
          <text x={W / 2} y={280} textAnchor="middle" fill="#d9e2e7" fontSize="12">
            LayerNorm / RMSNorm
          </text>
          <line x1={W / 2} y1={290} x2={W / 2} y2={306} stroke="#b6bfc4" strokeWidth="1.5" markerEnd="url(#arrow)" />
          <rect x={W / 2 - 90} y={306} width={180} height={30} rx={6} fill="#040907" stroke="#b8b2fc" />
          <text x={W / 2} y={326} textAnchor="middle" fill="#bbaffd" fontSize="13" fontWeight="700">
            FFN (MLP)
          </text>

          {/* add 2 */}
          <line x1={W / 2} y1={336} x2={W / 2} y2={352} stroke="#b6bfc4" strokeWidth="1.5" />
          <circle cx={W / 2} cy={366} r="14" fill="#040907" stroke="#00ffb0" strokeWidth="2" />
          <text x={W / 2} y={371} textAnchor="middle" fill="#00ffb0" fontSize="18" fontWeight="700">+</text>
          <line x1={W / 2} y1={380} x2={W / 2} y2={398} stroke="#b6bfc4" strokeWidth="1.5" markerEnd="url(#arrow)" />
          <text x={W / 2 + 12} y={396} fill="#b0b8bd" fontSize="11" fontFamily="ui-monospace">z (다음 블록으로)</text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 12 }}>
        <span className="chip">y = x + Attention(Norm(x))</span>
        <span className="chip">z = y + FFN(Norm(y))</span>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        · <b>Residual</b>이 없으면 100층에서 기울기가 층마다 곱해지며 소실/폭발. 있으면 기울기가 skip을 통해 그대로 전달됩니다.<br />
        · <b>Norm</b>이 없으면 층마다 활성값 크기가 요동쳐 학습이 불안정. LayerNorm(예전) 또는 RMSNorm(Llama 등)이 이걸 잡아줍니다.<br />
        · Pre-Norm(위 그림)은 서브층 <b>안</b>에서 norm하고 밖에서 add. 초창기 GPT는 Post-Norm이었지만 요즘은 대부분 Pre-Norm이에요.
      </div>
    </div>
  )
}

function ModelCard({ name, layers, d, heads, params }: { name: string; layers: number; d: number; heads: number; params: string }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ fontWeight: 600 }}>{name}</div>
        <span className="chip accent">{params}</span>
      </div>
      <div className="kv" style={{ marginTop: 10 }}>
        <div>층 수</div>
        <b>{layers}</b>
        <div>벡터 크기 d</div>
        <b>{d.toLocaleString()}</b>
        <div>어텐션 헤드</div>
        <b>{heads}</b>
        <div>어림 (층 × 12·d²)</div>
        <b>{formatParams(12 * d * d * layers)}</b>
      </div>
    </div>
  )
}

function formatParams(n: number): string {
  return n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : `${Math.round(n / 1e6)}M`
}

function TransformerDiagram() {
  const boxStyle: React.CSSProperties = {
    border: '1px solid var(--border-strong)',
    borderRadius: 10,
    padding: '10px 14px',
    background: 'var(--bg-elev-2)',
    minWidth: 260,
    textAlign: 'center',
  }
  const arrow = (
    <div style={{ textAlign: 'center', color: 'var(--text-mute)', fontSize: 18, lineHeight: 1 }}>↓</div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center', padding: '10px 0' }}>
      <div style={{ ...boxStyle, borderColor: '#b8b2fc', color: '#bbaffd' }}>입력: 토큰 번호들 (token ids)</div>
      {arrow}
      <div style={{ ...boxStyle }}>임베딩: 번호 → 벡터 · 위치 정보 추가</div>
      {arrow}

      <div style={{ border: '1px dashed var(--accent-dim)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
        <div className="mono dim" style={{ fontSize: 11 }}>이 블록을 N번 반복</div>
        <div style={{ ...boxStyle, borderColor: 'var(--accent-dim)' }}>LayerNorm → <b>Attention</b> → residual +
          <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>다른 토큰의 정보 가져오기</div></div>
        {arrow}
        <div style={{ ...boxStyle, borderColor: 'var(--accent-dim)' }}>LayerNorm → <b>FFN (MLP)</b> → residual +
          <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>토큰 하나씩 따로 가공하기</div></div>
      </div>

      {arrow}
      <div style={{ ...boxStyle }}>Final LayerNorm</div>
      {arrow}
      <div style={{ ...boxStyle }}>모든 후보 토큰의 점수 계산 (logits)</div>
      {arrow}
      <div style={{ ...boxStyle, borderColor: 'var(--accent)', color: 'var(--accent)' }}>점수를 확률로 바꿔 다음 토큰 하나 뽑기</div>
    </div>
  )
}

function NormDemo() {
  const [rawText, setRawText] = useState('1, 2, 3, 4, 5, 6, 7, 8')
  const parsed = useMemo(() => rawText.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n)), [rawText])
  const d = parsed.length

  const layerNormed = useMemo(() => {
    if (d === 0) return { mean: 0, std: 0, out: [] as number[] }
    const mean = parsed.reduce((a, b) => a + b, 0) / d
    const variance = parsed.reduce((a, b) => a + (b - mean) ** 2, 0) / d
    const std = Math.sqrt(variance + 1e-6)
    return { mean, std, out: parsed.map((x) => (x - mean) / std) }
  }, [parsed, d])

  const rmsNormed = useMemo(() => {
    if (d === 0) return { rms: 0, out: [] as number[] }
    const sq = parsed.reduce((a, b) => a + b * b, 0) / d
    const rms = Math.sqrt(sq + 1e-6)
    return { rms, out: parsed.map((x) => x / rms) }
  }, [parsed, d])

  const maxAbs = Math.max(1, ...parsed.map(Math.abs), ...layerNormed.out.map(Math.abs), ...rmsNormed.out.map(Math.abs))

  const bar = (val: number, color: string) => {
    const pct = Math.min(50, (Math.abs(val) / maxAbs) * 50)
    return (
      <div style={{ position: 'relative', height: 14, background: '#13202a', borderRadius: 3 }}>
        <div style={{
          position: 'absolute',
          left: val >= 0 ? '50%' : `${50 - pct}%`,
          width: `${pct}%`,
          top: 0, bottom: 0,
          background: color, borderRadius: 3, opacity: 0.7,
        }} />
        <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: '#1a4434' }} />
      </div>
    )
  }

  const residualIn = parsed
  const residualDelta = layerNormed.out.map((v) => v * 0.5) // 데모용: subnet 출력이 정규화된 값의 절반이라 가정
  const residualOut = residualIn.map((v, i) => v + residualDelta[i])

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>LayerNorm vs RMSNorm · residual 전후</div>
          <div className="dim" style={{ fontSize: 13 }}>
            벡터 하나를 넣어 <b>정규화된 값</b>과 <b>residual 후 값</b>이 어떻게 달라지는지 봅니다.
          </div>
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 10 }}>
        <span className="dim mono" style={{ fontSize: 12 }}>vector (comma):</span>
        <input aria-label="정규화할 벡터 (쉼표로 구분)" type="text" value={rawText} onChange={(e) => setRawText(e.target.value)} style={{ flex: 1, minWidth: 260 }} />
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>
            LayerNorm: (x − mean) / √(var + ε) · scale·shift 생략
          </div>
          <div className="mono" style={{ fontSize: 12, marginBottom: 6 }}>
            mean = <b className="accent">{layerNormed.mean.toFixed(3)}</b> · std = <b className="accent">{layerNormed.std.toFixed(3)}</b>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '30px 1fr 60px', gap: 4, marginBottom: 8 }}>
            {parsed.map((_, i) => (
              <div key={`ln-${i}`} style={{ display: 'contents' }}>
                <div className="mono mute" style={{ fontSize: 11 }}>x{i}</div>
                {bar(layerNormed.out[i] ?? 0, '#00ffb0')}
                <div className="mono" style={{ fontSize: 11, textAlign: 'right', color: 'var(--accent)' }}>
                  {(layerNormed.out[i] ?? 0).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>
            RMSNorm: x / √(mean(x²) + ε) · scale 생략 (평균 안 뺌)
          </div>
          <div className="mono" style={{ fontSize: 12, marginBottom: 6 }}>
            rms = <b className="accent">{rmsNormed.rms.toFixed(3)}</b>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '30px 1fr 60px', gap: 4, marginBottom: 8 }}>
            {parsed.map((_, i) => (
              <div key={`rms-${i}`} style={{ display: 'contents' }}>
                <div className="mono mute" style={{ fontSize: 11 }}>x{i}</div>
                {bar(rmsNormed.out[i] ?? 0, '#b8b2fc')}
                <div className="mono" style={{ fontSize: 11, textAlign: 'right', color: '#bbaffd' }}>
                  {(rmsNormed.out[i] ?? 0).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 20, marginBottom: 6 }}>
        Residual: out = x + subnet(Norm(x))  (여기서는 subnet(Norm(x)) = 0.5·LayerNorm(x) 데모용)
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '30px 1fr 1fr 1fr', gap: 4 }}>
        <div />
        <div className="mono mute" style={{ fontSize: 11, textAlign: 'center' }}>x (원 입력)</div>
        <div className="mono mute" style={{ fontSize: 11, textAlign: 'center' }}>subnet 출력</div>
        <div className="mono mute" style={{ fontSize: 11, textAlign: 'center' }}>residual 후</div>
        {parsed.map((_, i) => (
          <div key={`res-${i}`} style={{ display: 'contents' }}>
            <div className="mono mute" style={{ fontSize: 11 }}>x{i}</div>
            {bar(residualIn[i] ?? 0, '#f2af55')}
            {bar(residualDelta[i] ?? 0, '#b8b2fc')}
            {bar(residualOut[i] ?? 0, '#00ffb0')}
          </div>
        ))}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        · <b>LayerNorm</b>은 평균 0·분산 1로 정렬. 원조 Transformer, BERT, GPT-2 등 초기 트랜스포머의 표준.<br />
        · <b>RMSNorm</b>은 평균은 안 빼고 크기만 맞춰 파라미터·연산이 적음. Llama, Qwen 등 최근 오픈 LLM의 표준.<br />
        · <b>Residual</b>은 원 입력을 항상 살려두므로, subnet이 "덧붙일 미세한 조정"만 학습하면 됨 (기울기가 skip으로 그대로 흐름).
      </div>
    </div>
  )
}

function TensorShapeTracker() {
  const [B, setB] = useState(1)
  const [T, setT] = useState(4)
  const [dModel, setDModel] = useState(64)
  // 헤드 수는 d_model을 나누어떨어뜨려야 한다. d_model이 16의 배수이므로 1·2·4·8·16은 항상 가능.
  const [hIdx, setHIdx] = useState(3)
  const H = HEAD_OPTIONS[hIdx]
  const [vocab] = useState(1024)
  const dHead = dModel / H
  const intermediate = dModel * 4

  const steps = [
    { label: 'token ids', shape: `[${B}, ${T}]`, dtype: 'int32', note: 'Tokenizer가 낸 정수 시퀀스.' },
    { label: 'embedding lookup: E[ids]', shape: `[${B}, ${T}, ${dModel}]`, dtype: 'fp16', note: '단순 indexing. 각 id → d_model 벡터.' },
    { label: 'attention · Q,K,V 사영', shape: `[${B}, ${T}, ${dModel}]  → view as [${B}, ${H}, ${T}, ${dHead}]`, dtype: 'fp16', note: 'view(reshape+transpose)로 head 축 분리. MHA면 K,V도 [B,H,T,d_head]; GQA면 K,V는 kv_heads만큼.' },
    { label: 'scores = QKᵀ / √d_head', shape: `[${B}, ${H}, ${T}, ${T}]`, dtype: 'fp16', note: '쿼리 위치 T_q × 키 위치 T_k. Prefill이면 T_q=T_k=T, decode면 T_q=1.' },
    { label: 'softmax + causal mask', shape: `[${B}, ${H}, ${T}, ${T}]`, dtype: 'fp16', note: '각 row의 합=1, 미래 위치=0.' },
    { label: 'attn @ V', shape: `[${B}, ${H}, ${T}, ${dHead}]`, dtype: 'fp16', note: 'row(=쿼리) 별로 value의 가중합.' },
    { label: 'transpose + reshape (concat heads)', shape: `[${B}, ${T}, ${dModel}]`, dtype: 'fp16', note: '헤드를 다시 하나로 합쳐 d_model 폭.' },
    { label: '@ W_O + residual', shape: `[${B}, ${T}, ${dModel}]`, dtype: 'fp16', note: 'output projection 후 원 x에 더함.' },
    { label: 'FFN · SwiGLU (gate/up 사영)', shape: `[${B}, ${T}, ${intermediate}]  ×2`, dtype: 'fp16', note: '두 갈래로 확장. 그 사이 SiLU + elementwise.' },
    { label: 'FFN · W_down', shape: `[${B}, ${T}, ${dModel}]`, dtype: 'fp16', note: '다시 d_model로 축소, residual.' },
    { label: '최종 LayerNorm + lm_head', shape: `[${B}, ${T}, ${vocab}]`, dtype: 'fp16', note: '모든 위치의 다음 토큰 logits.' },
    { label: 'sampling (마지막 위치)', shape: `[${B}]`, dtype: 'int32', note: '학습 땐 모든 위치의 loss 평균, 추론 땐 마지막 위치만 뽑음.' },
  ]

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>한 배치를 관통하는 shape</div>
          <div className="dim" style={{ fontSize: 13 }}>
            숫자를 바꿔가며 각 단계의 텐서 shape 변화를 확인하세요.
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        <div>
          <SliderRow label="B (batch)" val={B} min={1} max={8} step={1} onChange={setB} />
          <SliderRow label="T (seq)" val={T} min={1} max={64} step={1} onChange={setT} />
        </div>
        <div>
          <SliderRow label="d_model" val={dModel} min={16} max={256} step={16} onChange={setDModel} />
          <SliderRow label="H (heads)" val={hIdx} min={0} max={HEAD_OPTIONS.length - 1} step={1} onChange={setHIdx} display={H} />
          <div className="mono mute" style={{ fontSize: 11, marginTop: 8 }}>
            d_head = d_model / H = {dHead} · FFN intermediate = 4·d = {intermediate} (예시 값 · 실제 SwiGLU 모델은 8/3·d ~ 3.5·d 안팎) · vocab = {vocab}
          </div>
        </div>
      </div>

<div className="hscroll-inner">
            <table style={{ width: '100%', minWidth: 460, borderCollapse: 'collapse', marginTop: 18, fontSize: 13 }}>
        <thead>
          <tr style={{ color: 'var(--text-mute)', textAlign: 'left' }}>
            <th style={cellHead}>단계</th>
            <th style={cellHead}>shape</th>
            <th style={cellHead}>dtype</th>
            <th style={cellHead}>비고</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s, i) => (
            <tr key={i}>
              <td style={cell}>{s.label}</td>
              <td style={{ ...cell, fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{s.shape}</td>
              <td style={{ ...cell, fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-mute)' }}>{s.dtype}</td>
              <td style={{ ...cell, color: 'var(--text-dim)' }}>{s.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  )
}

const cellHead: React.CSSProperties = { padding: '8px 10px', borderBottom: '1px solid var(--border)', fontWeight: 500, fontSize: 11, fontFamily: 'var(--mono)', letterSpacing: '0.08em', textTransform: 'uppercase' }
const cell: React.CSSProperties = { padding: '8px 10px', borderBottom: '1px solid var(--border)', verticalAlign: 'top' }

const HEAD_OPTIONS = [1, 2, 4, 8, 16]

function SliderRow({ label, val, onChange, min, max, step, display }: { label: string; val: number; onChange: (v: number) => void; min: number; max: number; step: number; display?: number }) {
  return (
    <div className="hstack" style={{ marginBottom: 6 }}>
      <span className="mono dim" style={{ width: 80, fontSize: 12 }}>{label}</span>
      <input aria-label={label} aria-valuetext={String(display ?? val)} type="range" min={min} max={max} step={step} value={val} onChange={(e) => onChange(Number(e.target.value))} style={{ width: 180 }} />
      <span className="mono" style={{ width: 40, fontSize: 12 }}>{display ?? val}</span>
    </div>
  )
}
