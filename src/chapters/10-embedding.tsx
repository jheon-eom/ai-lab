import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

export function EmbeddingChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="10 · LLM 파이프라인 ②"
        title="임베딩: 정수를 벡터로"
        lead="토큰 id는 그냥 번호일 뿐, 번호 자체에는 뜻이 없습니다. 임베딩 층은 번호마다 숫자 수천 개짜리 묶음(벡터)을 하나씩 대응시킵니다. 모델은 이 벡터로 계산하고, 토큰의 '의미'도 여기에 담깁니다."
      />

      <LabShortcut anchor="embedding-lookup" label="직접 살펴보기" />

      <LearningObjectives items={[
        '임베딩이 "토큰 번호 → 벡터"를 찾아 주는 표이고, 그 표의 숫자가 학습된다는 것을 이해한다.',
        '"의미가 방향에 담긴다"는 직관과, 실제 LLM에서는 문맥에 따라 표현이 계속 바뀐다는 사실을 구분한다.',
        '표에서 꺼내기만 해서는 토큰의 순서가 담기지 않아, 위치 정보를 따로 넣어야 함을 안다.',
        '(심화) 요즘 모델이 쓰는 RoPE가 어텐션 안에서 벡터를 회전시켜 위치를 넣는 방식임을 안다.',
      ]} />

      <ChapterTerms ids={['embedding', 'token', 'vector', 'dim', 'rope']} />

      <section id="embedding-lookup" className="section">
        <h2>표에서 꺼내기 (lookup)</h2>
        <p>
          <Term id="embedding">임베딩</Term> 층은 큰 표 하나입니다. 행은 토큰의 종류 수(vocab)만큼 있고, 행마다 숫자가 d개(<ChapterRef id="transformer" />에서 본 벡터 크기, 코드에서는 <span className="mono">d_model</span>) 적혀 있습니다.
          이 크기를 <span className="mono">[vocab, d]</span>라고 적습니다. Llama 3 8B라면 약 12만 8천 행에, 행마다 숫자 4,096개입니다.
        </p>
        <p>
          <Term id="token">토큰</Term> id가 40이면 40번째 <b>행</b>을 그대로 꺼냅니다. 곱셈 같은 계산은 없고, 번호로 찾아 꺼내기만 합니다.
          이렇게 꺼낸 숫자 묶음이 <Term id="vector">벡터</Term>이고, 이후 모든 층의 입력이 됩니다.
          표에 적힌 숫자는 사람이 정한 것이 아니라 <b>학습으로 정해진 가중치</b>입니다.
        </p>
        <p>
          이 표는 큽니다. Llama 3 8B의 표는 128,256 × 4,096 ≈ <b>5억 2천만 개</b> 숫자라, 16비트로 저장하면 <b>약 1 GB</b>입니다(모델 전체 약 16 GB의 약 6.5%).
          그런데 토큰 하나에는 그중 <b>한 행</b>, 숫자 4,096개(8 KB)만 읽습니다. <ChapterRef id="memory" />에서 「토큰마다 모델 전체를 읽는다」고 했지만,
          임베딩 표는 예외로 필요한 행만 꺼냅니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 토큰 id를 42에서 43으로 1만 바꾸면, 꺼내지는 벡터는 조금만 달라질까요, 전혀 다른 벡터가 될까요?
        </div>
        <EmbeddingDemo />
        <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
          <p style={{ margin: '8px 0 0' }}>
            전혀 다른 벡터가 나옵니다(첫 칸만 봐도 −0.407 → −0.870, 넷째 칸은 부호까지 바뀝니다). 이 실습의 값은 임의로 만든 것이지만 요점은 같습니다.
            id는 표의 몇 번째 행인지 가리키는 번호일 뿐이라, 번호가 가깝다고 벡터나 의미가 가까운 것은 아닙니다. 가까움은 학습된 벡터의 방향에서 생깁니다.
          </p>
        </details>
      </section>

      <section id="embedding-semantic" className="section">
        <h2>의미가 방향에 담긴다</h2>
        <p>
          벡터는 공간 속의 화살표로 생각할 수 있습니다. 숫자가 2개면 종이 위의 화살표이고, 숫자가 4,096개면 4,096차원 공간의 화살표입니다.
          잘 학습된 임베딩에서는 뜻이 비슷한 토큰의 화살표가 <b>비슷한 방향</b>을 가리키는 경향이 있습니다.
          <b> "왕 − 남자 + 여자 ≈ 여왕"</b> 같은 벡터 산수는 word2vec/GloVe 같은 초기 임베딩에서 유명해진 직관용 예시입니다.
          수천 차원은 그릴 수 없으므로, 아래 그림은 2차원에 단어를 <b>손으로 놓은 설명용 예시</b>입니다(실제 모델의 값을 줄인 것이 아닙니다).
        </p>
        <SemanticMap />
        <p>
          두 화살표가 얼마나 같은 방향인지는 <ChapterRef id="matmul" />에서 본 <Term id="dot-product">내적</Term>으로 잽니다.
          같은 자리 숫자끼리 곱해 더한 값이 크면 같은 쪽을, 0 근처면 서로 직각(관계없는 쪽)을, 음수면 반대쪽을 가리킵니다.
          화살표 길이의 영향을 빼려고 두 길이로 나눈 값을 <b>코사인 유사도</b>라고 부릅니다(−1~1).
          다음 장의 어텐션도, 이 장 끝에서 볼 검색도 이 계산으로 「얼마나 가까운가」를 정합니다.
        </p>
        <div className="callout">
          <b>단, 현대 LLM의 표현은 "문맥에 따라 계속 바뀝니다"</b>. 표에서 막 꺼낸 벡터는 어느 문장에서나 같습니다.
          하지만 트랜스포머 블록을 지날 때마다 <b>어텐션이 주변 토큰의 정보를 섞어</b>, 같은 토큰이라도 문장마다 다른 벡터가 됩니다.
          "배"가 타는 배인지 신체의 배인지는 표에서 정해지지 않고, <b>주변 토큰과 정보를 주고받으면서</b> 정해집니다. <ChapterRef id="attention" />에서 다룹니다.
        </div>
      </section>

      <section id="embedding-position" className="section">
        <h2>순서는 따로 넣어야 한다: 위치 정보</h2>
        <p>
          "dog bites man"(개가 사람을 문다)과 "man bites dog"(사람이 개를 문다)은 토큰이 완전히 같고 <b>순서만</b> 다릅니다. 뜻은 정반대입니다.
          그런데 표에서 꺼낸 벡터에는 "몇 번째 자리인지"가 들어 있지 않습니다. 뒤에서 이 벡터들을 섞는 <Term id="attention">어텐션</Term>(<ChapterRef id="attention" />)의 계산식에도 순서를 나타내는 항이 없습니다.
          그래서 위치 정보를 따로 넣어 줘야 합니다.
          방법은 크게 두 가지입니다.
        </p>
        <ul style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li><b>더하기 (예전 방식).</b> 자리마다 정해진 벡터를 하나씩 두고, 토큰 벡터에 그 자리의 벡터를 더합니다.</li>
          <li>
            <b>회전시키기 (요즘 방식, <Term id="rope">RoPE</Term>).</b> 입력에는 손대지 않고, 어텐션이 토큰끼리 점수를 매길 때
            벡터를 자리에 따라 조금씩 회전시킵니다. 그러면 두 토큰이 <b>서로 얼마나 떨어져 있는지</b>가 점수에 반영됩니다.
            Llama, Qwen 등 대부분의 최신 오픈 LLM이 이 방식을 씁니다.
          </li>
        </ul>
      </section>

      <section id="embedding-retrieval" className="section">
        <h2>검색에서 말하는 임베딩도 같은 것일까?</h2>
        <p>
          모두 숫자 벡터지만, 쓰임새와 만들어지는 과정이 다릅니다.
          토큰 표에서 한 행을 꺼낸 것만으로 문서 전체의 검색 표현이 완성되지는 않습니다.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 16 }}>
          <div className="card">
            <h3>입력 임베딩</h3>
            <p>토큰 id로 찾는 학습된 벡터입니다. 동일 모델의 동일 id라면 문맥에 상관없이 같은 행을 꺼냅니다.</p>
          </div>
          <div className="card">
            <h3>문맥 표현</h3>
            <p>블록을 지나며 주변 정보가 섞인 토큰별 벡터입니다. 같은 토큰도 앞의 문장에 따라 달라집니다.</p>
          </div>
          <div className="card">
            <h3>검색용 임베딩</h3>
            <p>질문·문서를 비교하도록 학습된 모델이 텍스트를 벡터로 바꿉니다. 문장·문서 단위 비교에 맞춰 사용합니다.</p>
          </div>
        </div>
        <div className="callout">
          <b>검색 실무로 연결:</b> 질문과 문서는 서로 호환되는 임베딩 모델·설정으로 변환해야 합니다.
          두 벡터의 차원 수가 같아도 서로 다른 모델의 좌표를 바로 비교할 수는 없습니다.
          유사도(보통 앞에서 본 코사인 유사도)는 내용의 관련성을 찾는 점수이며, 문서의 사실 여부를 보증하는 점수가 아닙니다.
        </div>
        <p className="dim">
          더 읽기: <a href="https://www.sbert.net/docs/sentence_transformer/usage/semantic_textual_similarity.html" target="_blank" rel="noreferrer">Sentence Transformers · 문장 임베딩과 유사도</a>.
          {' '}<ChapterRef id="korean-rag" />(한국어 RAG와 검색 평가)에서 검색 결과를 평가합니다.
        </p>
      </section>

      <AdvancedSection
        id="embedding-rope"
        title="RoPE: 회전으로 위치를 넣는 방법"
        summary="회전 각도가 자리에 따라 어떻게 달라지는지 돌려 보고, 회전이 어떻게 상대 위치가 되는지 수식과 숫자로 확인합니다."
        prereq="어텐션 장(Q·K와 내적)을 보고 오면 무엇을 회전시키는지 보입니다."
      >
        <section className="section">
          <p>
            <Term id="rope">RoPE</Term>(Rotary Position Embedding)는 위치를 <b>입력 벡터에 더하지 않고</b>, 어텐션이 두 토큰을 비교하는 순간에
            각 토큰의 벡터를 <b>위치에 비례한 각도만큼 회전</b>시킵니다. 두 토큰이 같은 만큼 떨어져 있으면 회전 차이도 같으므로,
            비교 결과가 "몇 번째인가"보다 <b>"얼마나 떨어져 있는가"(상대 위치)</b>에 따라 정해집니다.
          </p>
          <RopeDemo />
          <p>
            어텐션은 토큰마다 Q(무엇을 찾는지)와 K(무엇을 갖고 있는지) 벡터를 만들고, 둘의 내적으로 "얼마나 주목할지"를 정합니다
            (<Term id="qkv">Q·K·V</Term> · <ChapterRef id="attention" />). RoPE는 이 내적 직전에 Q와 K를 <b>각자의 위치만큼</b> 회전시킵니다.
          </p>
          <pre>{`# 예전 방식: 입력 임베딩에 위치 벡터를 더한다
x = TokenEmbedding[token_id] + PositionEncoding[position]

# RoPE: Q, K의 (2i, 2i+1) 차원 쌍을 각 위치 p마다 p · θ_i 만큼 회전
# θ_i = base^(-2i/d_head)   (base ≈ 10000, d_head = 헤드 하나의 차원)
def rope(x, p):
    for i in range(0, d_head, 2):
        angle = p * base ** (-i / d_head)
        c, s = cos(angle), sin(angle)
        x[i], x[i+1] = x[i]*c - x[i+1]*s, x[i]*s + x[i+1]*c
    return x

Q_rot = rope(Q, position_of_query)
K_rot = rope(K, position_of_key)
attn  = softmax(Q_rot @ K_rot.T / √d_head) @ V`}</pre>
          <RopeRelativeCheck />
          <p className="dim" style={{ fontSize: 13 }}>
            위치를 넣는 방법은 이 밖에도 있습니다. ALiBi는 회전 대신 어텐션 점수에 거리에 비례한 감점을 더합니다.
            그리고 상대 위치를 쓴다는 것과, 학습 때 본 것보다 <b>긴 컨텍스트에서도 잘 동작한다</b>는 것은 별개의 문제입니다.
            길이 확장이 저절로 보장되지는 않아서, 위치 스케일을 조정하는 별도 기법(예: YaRN)이 따로 연구되어 있습니다.
          </p>
        </section>
      </AdvancedSection>

      <AdvancedSection
        id="embedding-multimodal"
        title="이미지는 어떻게 입력되나 — 조각을 벡터로"
        summary="이미지 인코더와 학습된 연결부가 시각 정보를 언어 모델에 전달하는 한 가지 대표 구조를 살펴봅니다."
        prereq="위 '표에서 꺼내기'를 읽고 오면 무엇이 같고 무엇이 다른지 바로 보입니다."
      >
        <section className="section">
          <p>
            LLaVA 같은 구조에서는 기존 언어 모델 앞에 <b>이미지 인코더와 학습된 연결부</b>를 붙입니다. 여기서는 이 방식을 예로 듭니다.
            글자 토큰은 id로 임베딩 표의 행을 꺼내지만, 이미지에는 id도 표도 없습니다.
            대신 이미지를 작은 정사각형 <b>조각(패치)</b>으로 자르고, 별도의 인코더가 조각마다 픽셀 값에서 벡터를 계산합니다.
            이것이 <Term id="multimodal-input">멀티모달 입력</Term>의 한 형태입니다. 별도의 교차 어텐션 등으로 이미지 정보를 전달하는 구조도 있습니다.
          </p>
          <pre>{`# 글자: 표에서 꺼낸다
x_text  = TokenEmbedding[token_ids]            # [T, d]

# 이미지: 조각마다 벡터를 계산한다 (표에 없음)
patches = split(image, patch=16)               # [N, 16*16*3]  N = 조각 수
x_image = Project(VisionEncoder(patches))      # [N, d]  ← 차원 d를 글자 쪽과 맞춘다

# 연결부를 학습해 언어 모델이 활용할 표현으로 만든 뒤 시퀀스로 연결한다
x = concat(x_text_앞, x_image, x_text_뒤)      # [T + N, d]`}</pre>
          <PatchDemo />
          <div className="callout">
            <b>숫자의 개수만 맞춘다고 이미지를 이해하지는 않습니다.</b> 연결부와 모델은 이미지·텍스트의 관계를 학습해야 합니다.
            실제 이미지 토큰 수는 패치 크기뿐 아니라 해상도 조정·자르기·특징 합치기 등 모델의 전처리에 따라 달라집니다.
            {' '}<a href="https://huggingface.co/docs/transformers/model_doc/llava" target="_blank" rel="noreferrer">구조 예시 · Hugging Face LLaVA</a>.
          </div>
          <div className="callout">
            <b>이미지는 컨텍스트를 많이 씁니다.</b> 조각 하나가 시퀀스의 위치 하나를 차지합니다.
            조각 수는 이미지 넓이에 비례하므로, 한 변을 2배로 키우면 위치는 4배가 됩니다.
            그 위치들은 글자 토큰과 똑같이 윈도우를 쓰고 어텐션 계산에 들어갑니다.
            그래서 모델에 따라 조각을 다시 합쳐 개수를 줄이거나, 큰 이미지를 줄여서 넣는 단계를 둡니다.
          </div>
          <p className="dim" style={{ fontSize: 13 }}>
            여기서 다룬 것은 입력 쪽입니다. 이미지를 입력받는 LLM의 출력은 보통 여전히 글자 토큰입니다.
            "이미지를 본다"는 것은 이미지 위치의 벡터에 어텐션을 걸어 다음 글자 토큰을 고른다는 뜻입니다.
          </p>
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="embedding"
        questions={[
          {
            q: '임베딩 층에서 실제로 일어나는 연산은?',
            options: [
              '토큰 id 숫자의 크기에 비례하도록 벡터 값을 계산하는 연산',
              '토큰 id를 번호 삼아 [vocab, d] 표의 한 행을 그대로 꺼내기 (lookup)',
              '주변 토큰과의 관계를 보고 그때그때 벡터를 새로 계산하는 연산',
              '정수 id를 같은 값의 실수로 바꿔 d칸에 똑같이 채워 넣는 연산',
            ],
            answer: 1,
            explain: '임베딩은 번호로 행을 찾아 꺼내는 표입니다. 곱셈 없이 꺼내기만 하고, 표의 숫자는 학습으로 정해집니다.',
            review: { label: '표에서 꺼내기 (lookup)', href: 'embedding-lookup' },
          },
          {
            q: '"현대 LLM의 표현은 문맥에 따라 계속 바뀐다"는 문장을 가장 잘 설명하는 것은?',
            options: [
              '토크나이저가 문맥을 보고 같은 단어를 매번 다른 토큰 id로 바꾸기 때문이다',
              '표에서 막 꺼낸 벡터는 늘 같지만, 트랜스포머 블록의 어텐션이 주변 토큰의 정보를 섞어 문장마다 다른 벡터로 바꾼다',
              '임베딩 표의 값이 문장을 처리할 때마다 그 문장에 맞게 다시 학습되기 때문이다',
              '샘플링의 무작위성 때문에 같은 토큰도 실행할 때마다 다른 행을 꺼내기 때문이다',
            ],
            answer: 1,
            explain: '고정된 정적 임베딩(word2vec 등)과 달리, LLM은 층을 통과할수록 같은 토큰도 문장에 따라 다른 벡터가 됩니다.',
            review: { label: '의미가 방향에 담긴다', href: 'embedding-semantic' },
          },
          {
            q: '위치 정보를 넣는 이유로 가장 알맞은 것은?',
            options: [
              '토큰 id가 클수록 문장 뒤쪽에 오는 토큰이라, 그 크기를 보정해 주어야 하기 때문',
              '표에서 꺼낸 벡터에는 몇 번째 자리인지가 없어, 그대로 두면 순서가 다른 문장을 구별하지 못하기 때문',
              '컨텍스트 윈도우를 넘는 입력을 어디서 잘라낼지 모델에게 알려 주어야 하기 때문',
              '같은 토큰이 여러 번 나오면 임베딩 표에서 같은 행을 다시 꺼낼 수 없기 때문',
            ],
            answer: 1,
            explain: '표에서 꺼내기는 토큰을 하나씩 따로 벡터로 바꾸고, 어텐션 계산식에도 순서를 나타내는 항이 없습니다. 그래서 위치 정보(자리마다 벡터를 더하는 방식, RoPE 같은 회전 방식 등)를 따로 넣어 순서를 알려 줘야 합니다.',
            review: { label: '위치 정보', href: 'embedding-position' },
          },
        ]}
      />
    </>
  )
}

function RopeDemo() {
  const [pos, setPos] = useState(3)
  const maxPos = 12

  // 차원 쌍 3개만 골라 나란히 보여 준다(쌍마다 회전 속도 θ와 회전 전 벡터).
  const pairs = [
    { freq: 1.0, base: [1, 0], color: '#00ffb0', label: '차원 쌍 0 (θ = 1.0)' },
    { freq: 0.3, base: [0.7, 0.7], color: '#b8b2fc', label: '차원 쌍 1 (θ = 0.3)' },
    { freq: 0.09, base: [0, 1], color: '#f2af55', label: '차원 쌍 2 (θ = 0.09)' },
  ]

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>RoPE: 위치가 곧 회전각</div>
          <div className="dim" style={{ fontSize: 13 }}>
            벡터 차원을 <b>(x, y) 쌍</b>으로 묶고, 각 쌍을 <b>위치 × θ<sub>i</sub></b>만큼 회전시킵니다.
            θ가 작은 쌍은 천천히, 큰 쌍은 빠르게 돕니다.
          </div>
        </div>
      </div>

      <div className="hstack" style={{ marginBottom: 16 }}>
        <span className="dim">토큰 위치</span>
        <input aria-label="토큰 위치"
          type="range"
          min="0"
          max={maxPos}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          style={{ width: 220 }}
        />
        <span className="chip accent mono">위치 = {pos}</span>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        {pairs.map((p) => {
          const angle = pos * p.freq
          const rotated = [
            p.base[0] * Math.cos(angle) - p.base[1] * Math.sin(angle),
            p.base[0] * Math.sin(angle) + p.base[1] * Math.cos(angle),
          ]
          const S = 180
          const cx = S / 2
          const cy = S / 2
          const scale = 60
          const bx = cx + p.base[0] * scale
          const by = cy - p.base[1] * scale
          const rx = cx + rotated[0] * scale
          const ry = cy - rotated[1] * scale

          // arc: 기준 벡터(점선) 방향에서 회전된 벡터 방향까지. 한 바퀴를 넘으면 남은 각만 그린다.
          const startAngle = Math.atan2(p.base[1], p.base[0])
          const endAngle = startAngle + angle
          const largeArc = angle % (2 * Math.PI) > Math.PI ? 1 : 0
          const arcR = 32
          const arcStart = { x: cx + arcR * Math.cos(startAngle), y: cy - arcR * Math.sin(startAngle) }
          const arcEnd = { x: cx + arcR * Math.cos(endAngle), y: cy - arcR * Math.sin(endAngle) }

          return (
            <div key={p.label}>
              <div className="mono dim" style={{ fontSize: 11, marginBottom: 4 }}>{p.label}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <svg role="img" aria-label={`${p.label}: 위치 ${pos}에서 ${angle.toFixed(2)} 라디안 회전`} viewBox={`0 0 ${S} ${S}`} style={{ width: S, height: S, background: '#040907', border: '1px solid var(--border)', borderRadius: 10 }}>
                  {/* axes */}
                  <line x1={0} y1={cy} x2={S} y2={cy} stroke="#1b2429" />
                  <line x1={cx} y1={0} x2={cx} y2={S} stroke="#1b2429" />
                  {/* unit circle */}
                  <circle cx={cx} cy={cy} r={scale} fill="none" stroke="#040907" strokeDasharray="3 4" />

                  {/* arc */}
                  <path
                    d={`M ${arcStart.x} ${arcStart.y} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEnd.x} ${arcEnd.y}`}
                    fill="none" stroke={p.color} strokeWidth="1.5" opacity="0.6"
                  />

                  {/* base vector (faded) */}
                  <line x1={cx} y1={cy} x2={bx} y2={by} stroke={p.color} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.4" />
                  <circle cx={bx} cy={by} r={3} fill={p.color} opacity="0.4" />

                  {/* rotated vector */}
                  <line x1={cx} y1={cy} x2={rx} y2={ry} stroke={p.color} strokeWidth="2.5" />
                  <circle cx={rx} cy={ry} r={5} fill={p.color} />

                  <text x={cx + 4} y={cy - 4} fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">0</text>
                </svg>

                <div className="mono" style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                  <div>각도 = 위치 × θ</div>
                  <div>= {pos} × {p.freq}</div>
                  <div className="accent">= {angle.toFixed(2)} 라디안</div>
                  <div className="mute" style={{ marginTop: 6, fontSize: 11 }}>
                    ({rotated[0].toFixed(2)}, {rotated[1].toFixed(2)})
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 20 }}>
        점선은 회전 전, 실선은 회전 후의 벡터입니다. 핵심: 두 토큰을 비교할 때는 각자의 회전이 서로 상쇄되어 <b>위치의 차이</b>만 남습니다.
        위치 3과 1을 비교하든 12와 10을 비교하든 차이는 똑같이 2입니다(수식과 숫자 확인은 아래).
      </div>
    </div>
  )
}

// RoPE의 상대 위치 성질을 숫자로 확인: 한 쌍(2차원)만 놓고 Q·K를 각자 위치만큼 돌린 뒤 내적한다.
function RopeRelativeCheck() {
  const theta = 0.3
  const qv = [1, 0]
  const kv = [0.7, 0.7]
  const rot = (v: number[], a: number) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)]
  const rows = [
    { m: 3, n: 1 },
    { m: 7, n: 5 },
    { m: 12, n: 10 },
    { m: 3, n: 2 },
  ].map(({ m, n }) => {
    const a = rot(qv, m * theta)
    const b = rot(kv, n * theta)
    return { m, n, dot: a[0] * b[0] + a[1] * b[1] }
  })

  return (
    <div className="card padded" style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>숫자로 확인 — 위치 차이가 같으면 내적도 같다</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 10 }}>
        차원 쌍 하나(θ = {theta})에서 Q = ({qv.join(', ')}), K = ({kv.join(', ')})를 각자 위치만큼 회전시킨 뒤의 내적입니다.
      </div>
      <div className="mono" style={{ fontSize: 12, lineHeight: 1.9 }}>
        {rows.map((r) => (
          <div key={`${r.m}-${r.n}`}>
            Q 위치 {r.m} · K 위치 {r.n} (차이 {r.m - r.n}) → 내적 <b className={r.m - r.n === 2 ? 'accent' : ''}>{r.dot.toFixed(3)}</b>
          </div>
        ))}
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
        위치가 3·1이든 12·10이든 차이가 2이면 값이 같고, 차이가 1로 바뀌면 값이 달라집니다. 절대 위치는 사라지고 상대 위치만 남는 것입니다.
      </div>
    </div>
  )
}

// 실습용 표의 한 행. 학습된 값 대신 id로 정해지는 임의의 숫자(같은 id면 늘 같은 값)를 쓴다.
const EMBED_ROWS = 100
const EMBED_DIM = 8
function embedRow(id: number): number[] {
  const out: number[] = []
  let state = (id * 9973) | 0
  for (let i = 0; i < EMBED_DIM; i++) {
    state = ((Math.imul(state, 1103515245) + 12345) | 0) & 0x7fffffff
    out.push(Number(((state / 0x7fffffff) * 2 - 1).toFixed(3)))
  }
  return out
}
function cellColor(n: number) {
  return n > 0 ? `rgba(76,219,229,${Math.min(1, Math.abs(n))})` : `rgba(254,169,183,${Math.min(1, Math.abs(n))})`
}

function EmbeddingDemo() {
  const [id, setId] = useState(42)
  const vector = useMemo(() => embedRow(id), [id])
  // 고른 행의 앞뒤 두 행씩, 표 끝에서는 안쪽으로 밀어 늘 다섯 행을 보여 준다.
  const first = Math.max(0, Math.min(EMBED_ROWS - 5, id - 2))
  const rows = Array.from({ length: 5 }, (_, k) => first + k)

  return (
    <div className="card padded">
      <div className="hstack">
        <span className="dim">토큰 id</span>
        <input aria-label="토큰 id"
          type="range"
          min="0"
          max={EMBED_ROWS - 1}
          value={id}
          onChange={(e) => setId(Number(e.target.value))}
          style={{ width: 240 }}
        />
        <input aria-label="토큰 id 직접 입력"
          type="number"
          value={id}
          min="0"
          max={EMBED_ROWS - 1}
          style={{ width: 80 }}
          onChange={(e) => setId(Math.max(0, Math.min(EMBED_ROWS - 1, Number(e.target.value))))}
        />
      </div>

      <div className="mono dim" style={{ fontSize: 12, marginTop: 18, marginBottom: 6 }}>
        임베딩 표 E · 행 {EMBED_ROWS}개 × 칸 {EMBED_DIM}개 중 {first}~{first + 4}번째 행
      </div>
      <div role="img" aria-label={`임베딩 표의 ${first}번부터 ${first + 4}번 행. ${id}번 행을 꺼냄`} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {first > 0 && <div className="mute mono" style={{ fontSize: 11, paddingLeft: 4 }}>⋮</div>}
        {rows.map((r) => {
          const picked = r === id
          return (
            <div
              key={r}
              style={{
                display: 'grid',
                gridTemplateColumns: '64px repeat(8, minmax(0, 1fr))',
                gap: 3,
                alignItems: 'center',
                padding: 3,
                borderRadius: 6,
                border: picked ? '1px solid var(--accent)' : '1px solid transparent',
                opacity: picked ? 1 : 0.45,
              }}
            >
              <span className="mono" style={{ fontSize: 12, color: picked ? 'var(--accent)' : 'var(--text-dim)' }}>
                {picked ? '▶ ' : ''}행 {r}
              </span>
              {embedRow(r).map((n, i) => (
                <span key={i} style={{ height: 16, borderRadius: 3, background: cellColor(n) }} />
              ))}
            </div>
          )
        })}
        {first + 5 < EMBED_ROWS && <div className="mute mono" style={{ fontSize: 11, paddingLeft: 4 }}>⋮</div>}
      </div>

      <div style={{ marginTop: 16 }}>
        <div className="mono dim" style={{ fontSize: 12, marginBottom: 6 }}>꺼낸 행 E[{id}] = 토큰 {id}의 벡터</div>
        <div className="embed-vector">
          {vector.map((n, i) => (
            <div
              key={i}
              className="mono embed-vector-cell"
              // Faint cells sit on the dark page, so they need light text; strong cells flip to dark.
              style={{ background: cellColor(n), color: Math.abs(n) > 0.5 ? '#04121a' : 'var(--text)' }}
            >
              {n.toFixed(3)}
            </div>
          ))}
        </div>
        <div className="dim" style={{ fontSize: 12, marginTop: 8 }}>
          실제 모델은 d가 수백~수만입니다(GPT-2 Small 768, Llama 3 8B 4,096, Llama 3 405B 16,384). 여기서는 행 {EMBED_ROWS}개, 칸 {EMBED_DIM}개로 줄였고 값도 임의로 만든 것입니다.
        </div>
      </div>
    </div>
  )
}

const words: { w: string; x: number; y: number; cat: string }[] = [
  { w: '개', x: -3, y: 2, cat: 'animal' },
  { w: '고양이', x: -2.5, y: 2.4, cat: 'animal' },
  { w: '강아지', x: -3.2, y: 1.6, cat: 'animal' },
  { w: '호랑이', x: -2.1, y: 2.9, cat: 'animal' },
  { w: '사과', x: 2.6, y: 1.8, cat: 'fruit' },
  { w: '배', x: 3.1, y: 2.2, cat: 'fruit' },
  { w: '포도', x: 2.9, y: 1.3, cat: 'fruit' },
  { w: '왕', x: -1, y: -2.4, cat: 'royal' },
  { w: '여왕', x: 1.2, y: -2.6, cat: 'royal' },
  { w: '남자', x: -1.3, y: -1.2, cat: 'gender' },
  { w: '여자', x: 1.1, y: -1.3, cat: 'gender' },
]

const WORD_GROUPS: Record<string, { label: string; color: string }> = {
  animal: { label: '동물', color: '#00ffb0' },
  fruit: { label: '과일', color: '#f2af55' },
  royal: { label: '왕족', color: '#b8b2fc' },
  gender: { label: '성별', color: '#ff9fa9' },
}

// 「왕 − 남자 + 여자 ≈ 여왕」을 보여 주는 두 화살표. 끝점은 위 words의 좌표와 같다.
const ANALOGY_ARROWS = [
  { from: [-1, -2.4], to: [1.2, -2.6], label: '왕 → 여왕', color: '#b8b2fc' },
  { from: [-1.3, -1.2], to: [1.1, -1.3], label: '남자 → 여자', color: '#ff9fa9' },
]

function SemanticMap() {
  const W = 600
  const H = 380
  const toX = (x: number) => W / 2 + x * 60
  const toY = (y: number) => H / 2 - y * 60

  return (
    <div className="card">
      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="2차원에 손으로 놓은 임베딩 예시: 비슷한 뜻의 단어가 가까이 놓이고, 왕→여왕과 남자→여자 화살표가 거의 같은 방향" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 510, width: '100%', maxWidth: 720 }}>
          <defs>
            {ANALOGY_ARROWS.map((a, i) => (
              <marker key={i} id={`analogy-head-${i}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={a.color} />
              </marker>
            ))}
          </defs>
          <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke="#040907" />
          <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="#040907" />

          {ANALOGY_ARROWS.map((a, i) => {
            // 화살촉이 점에 묻히지 않게 끝을 점 반지름만큼 당긴다.
            const x1 = toX(a.from[0])
            const y1 = toY(a.from[1])
            const x2 = toX(a.to[0])
            const y2 = toY(a.to[1])
            const len = Math.hypot(x2 - x1, y2 - y1)
            const ex = x2 - ((x2 - x1) / len) * 9
            const ey = y2 - ((y2 - y1) / len) * 9
            return (
              <g key={a.label}>
                <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={a.color} strokeOpacity="0.7" strokeDasharray="4 4" markerEnd={`url(#analogy-head-${i})`} />
                <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 18} fill={a.color} fontSize="11" textAnchor="middle">{a.label}</text>
              </g>
            )
          })}

          {words.map((w) => (
            <g key={w.w}>
              <circle cx={toX(w.x)} cy={toY(w.y)} r={6} fill={WORD_GROUPS[w.cat].color} />
              <text x={toX(w.x) + 10} y={toY(w.y) + 4} fill="var(--text)" fontSize="12">
                {w.w}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="hstack" style={{ padding: 12 }}>
        {Object.entries(WORD_GROUPS).map(([k, g]) => (
          <span key={k} className="chip" style={{ color: g.color, borderColor: g.color + '55' }}>
            {g.label}
          </span>
        ))}
      </div>
      <div className="dim" style={{ fontSize: 12, padding: '0 12px 12px' }}>
        점선 화살표 두 개(왕 → 여왕, 남자 → 여자)가 거의 같은 방향입니다. 그래서 왕에서 남자 쪽을 빼고 여자 쪽을 더하면 여왕 근처에 닿습니다.
        좌표는 설명을 위해 손으로 놓은 것입니다.
      </div>
    </div>
  )
}

// 개념 계산: 조각 수 = (한 변 ÷ 조각 크기)². 실제 모델은 조각을 합치거나 타일로 나누는 등 세부가 다르다.
const PATCH_SIDES = [224, 448, 672, 896]
const PATCH_SIZES = [14, 16, 28, 32]

function PatchDemo() {
  const [side, setSide] = useState(224)
  const [patch, setPatch] = useState(16)
  const perSide = Math.floor(side / patch)
  const count = perSide * perSide
  // 그림은 최대 32칸까지만 그리고, 그 이상은 숫자로만 보여준다.
  const drawn = Math.min(perSide, 32)
  const cell = 160 / drawn

  return (
    <div className="card padded">
      <div className="hstack" style={{ flexWrap: 'wrap', gap: 16 }}>
        <label className="hstack" style={{ gap: 8 }}>
          <span className="dim">이미지 한 변</span>
          <select value={side} onChange={(e) => setSide(Number(e.target.value))} aria-label="이미지 한 변의 픽셀 수">
            {PATCH_SIDES.map((v) => (
              <option key={v} value={v}>{v}px</option>
            ))}
          </select>
        </label>
        <label className="hstack" style={{ gap: 8 }}>
          <span className="dim">조각 크기</span>
          <select value={patch} onChange={(e) => setPatch(Number(e.target.value))} aria-label="조각 한 변의 픽셀 수">
            {PATCH_SIZES.map((v) => (
              <option key={v} value={v}>{v}px</option>
            ))}
          </select>
        </label>
      </div>

      <div className="hstack" style={{ flexWrap: 'wrap', gap: 20, marginTop: 14, alignItems: 'center' }}>
        <svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label={`${perSide}×${perSide} 격자로 자른 이미지`}>
          <rect x="0" y="0" width="160" height="160" fill="#040907" stroke="var(--border-strong)" />
          {Array.from({ length: drawn - 1 }, (_, i) => (
            <g key={i}>
              <line x1={(i + 1) * cell} y1="0" x2={(i + 1) * cell} y2="160" stroke="#00ffb055" strokeWidth="0.6" />
              <line x1="0" y1={(i + 1) * cell} x2="160" y2={(i + 1) * cell} stroke="#00ffb055" strokeWidth="0.6" />
            </g>
          ))}
        </svg>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <div className="mono" style={{ fontSize: 13 }}>
            {perSide} × {perSide} = <b style={{ color: 'var(--accent)' }}>{count.toLocaleString()}</b>개 위치
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 6, lineHeight: 1.7 }}>
            이 이미지 한 장이 시퀀스에서 {count.toLocaleString()}개 위치를 차지합니다.
            글자 100토큰짜리 문단의 약 {(count / 100).toFixed(1)}배입니다.
            {perSide > drawn ? ` (그림은 ${drawn}칸까지만 그렸습니다.)` : ''}
          </div>
        </div>
      </div>
      <div className="mono mute" style={{ fontSize: 11, marginTop: 10 }}>
        개념 계산 · 실제 모델은 조각을 합치거나 이미지를 여러 타일로 나누는 등 방식이 다릅니다.
      </div>
    </div>
  )
}
