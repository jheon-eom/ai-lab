import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import {
  ATTENTION_SAMPLE_MODEL,
  ATTENTION_SAMPLE_STATS,
  ATTENTION_SAMPLE_TEXT,
  ATTENTION_SAMPLE_TOKENS,
  ATTENTION_SAMPLE_VIEWS,
  type AttentionViewKey,
} from './attention-samples'

export function AttentionChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="11 · LLM 파이프라인 ③"
        title="어텐션: 어느 토큰을 볼까"
        lead="트랜스포머의 심장입니다. 토큰 하나만 봐서는 뜻이 정해지지 않을 때가 많습니다. 어텐션은 각 토큰이 앞에 온 토큰들을 둘러보고, 도움이 되는 토큰의 정보를 더 많이 가져오게 하는 계산입니다."
      />

      <LabShortcut anchor="attn-exact" label="한 셀 계산 실습으로 바로가기" />

      <LearningObjectives items={[
        '어텐션이 푸는 문제를 설명한다: 같은 토큰이라도 앞에 온 토큰에 따라 뜻이 달라져야 한다.',
        '질문(Q) · 이름표(K) · 내용(V)의 역할과, "점수 → 미래 가리기 → 비율 → 섞기" 네 단계를 말로 설명한다.',
        '학습으로 고정되는 것(W_Q, W_K, W_V)과 입력마다 새로 계산되는 것(Q, K, V, 어텐션 비율)을 구분한다.',
        '헤드를 여러 개 두는 이유를 말하고, K/V를 나눠 쓰는 GQA가 KV 캐시를 얼마나 줄이는지 계산한다.',
        '프롬프트가 길수록 첫 토큰이 늦게 나오는 이유를 "토큰 쌍의 수"로 설명한다.',
      ]} />

      <ChapterTerms ids={['attention', 'qkv', 'dot-product', 'softmax', 'kv-cache']} />

      <section id="attn-why" className="section">
        <h2>왜 다른 토큰을 봐야 하나</h2>
        <p>
          <ChapterRef id="embedding" />에서 본 것처럼, 토큰은 표에서 꺼낸 <Term id="vector">벡터</Term>로 시작합니다.
          그런데 그 표에는 토큰마다 벡터가 <b>하나뿐</b>입니다. "배"는 타는 배일 때도, 신체의 배일 때도 처음에는 똑같은 벡터입니다.
          어느 쪽 뜻인지는 <b>앞에 온 토큰</b>을 봐야 알 수 있습니다.
        </p>
        <p>
          <Term id="attention">어텐션</Term>이 이 일을 합니다. 각 토큰이 자기 앞의 토큰들을 둘러보고,
          도움이 되는 토큰의 정보를 <b>더 큰 비율로</b> 가져와 자기 벡터에 섞습니다.
          이 장에서는 그 비율을 <b>어텐션 비율</b>이라고 부르겠습니다. 아래에서 두 문장을 바꿔 보세요.
        </p>
        <AttentionIntuition />
        <p>
          이 장의 나머지는 한 가지 질문에 답합니다. <b>그 비율은 어떻게 계산되는가.</b>
        </p>
      </section>

      <section id="attn-qkv" className="section">
        <h2>질문 · 이름표 · 내용: Q, K, V</h2>
        <p>
          누구의 정보를 얼마나 가져올지 정하려고, 각 토큰은 자기 벡터에서 세 가지 벡터를 만듭니다.
          이 셋을 <Term id="qkv">Query, Key, Value</Term>, 줄여서 Q, K, V라고 부릅니다.
        </p>
        <ul style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li><b>Q (질문)</b> — "나는 이런 정보를 찾고 있다." 둘러보는 토큰이 내놓습니다.</li>
          <li><b>K (이름표)</b> — "나는 이런 정보를 갖고 있다." 둘러봄을 당하는 토큰이 내놓습니다.</li>
          <li><b>V (내용)</b> — 선택되었을 때 실제로 건네주는 정보입니다.</li>
        </ul>
        <p>
          도서관에 비유하면 Q는 검색어, K는 책등에 붙은 분류표, V는 책의 내용입니다.
          다른 점이 하나 있습니다. 도서관에서는 책 한 권을 고르지만, 어텐션은 <b>모든 책을 비율대로 조금씩 섞어</b> 가져옵니다.
        </p>
        <p>비율은 네 단계로 정해집니다.</p>
        <ol style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li>
            <b>점수 매기기.</b> 내 Q와 상대의 K를 <Term id="dot-product">내적</Term>합니다. 같은 자리의 숫자끼리 곱해서 모두 더하는 계산으로,
            <ChapterRef id="embedding" />에서 두 벡터가 얼마나 같은 방향인지 재던 바로 그 계산입니다. "내 질문과 저 이름표가 얼마나 맞는가"의 점수입니다.
            그다음 벡터에 든 숫자 개수 d의 제곱근(√d)으로 나눠, 숫자가 많다는 이유만으로 점수가 커지지 않게 합니다.
            위치를 RoPE로 넣는 모델은 이 내적 직전에 Q와 K를 각자의 자리만큼 회전시킵니다(<a href="#embedding::embedding-rope">임베딩 장 심화</a>).
          </li>
          <li>
            <b>미래 가리기.</b> 자기보다 뒤에 있는 토큰의 점수는 −∞로 바꿉니다. 이것을 <b>인과 마스크(causal mask)</b>라고 합니다.
            모델이 하는 일은 다음 토큰을 맞히는 것이므로, 뒤에 올 토큰을 미리 보면 안 됩니다.
          </li>
          <li>
            <b>비율로 바꾸기.</b> <Term id="softmax">softmax</Term>로 점수들을 합이 1인 비율로 바꿉니다.
            점수가 높을수록 비율이 크고, −∞였던 자리는 정확히 0이 됩니다.
          </li>
          <li>
            <b>내용 섞기.</b> 각 토큰의 V에 그 비율을 곱해 모두 더합니다. 비율이 큰 토큰의 내용이 많이 들어간 벡터 하나가 나오고,
            이것이 이 토큰이 어텐션으로 얻은 새 정보입니다.
          </li>
        </ol>
        <div className="callout">
          <b>학습으로 고정되는 것과, 매번 새로 계산되는 것.</b> 토큰 벡터에서 Q, K, V를 만드는 방법은
          세 행렬 <span className="mono">W_Q, W_K, W_V</span>에 들어 있습니다. 토큰 벡터에 이 행렬을 곱하면 Q, K, V가 나옵니다.
          이 행렬은 <Term id="weight">가중치</Term>라서 학습이 끝나면 바뀌지 않습니다.
          반면 Q, K, V와 어텐션 비율은 저장된 값이 아니라 <b>입력이 들어올 때마다 새로 계산</b>됩니다.
          그래서 같은 모델이라도 문장이 바뀌면 누가 누구를 보는지가 통째로 바뀝니다.
          어텐션 비율을 "attention weight"라고 부르는 자료도 많지만, 학습되는 가중치와는 다른 것입니다.
        </div>
      </section>

      <section id="attn-exact" className="section">
        <h2>직접 계산해 보기 · 토큰 3개짜리 어텐션</h2>
        <p>
          아래는 토큰 3개, 벡터마다 숫자 2개인 아주 작은 어텐션입니다. 크기만 작을 뿐 실제 모델과 같은 수식으로 계산합니다.
          표마다 <b>행 하나가 토큰 하나</b>입니다. 바꾸기 전에 결과를 먼저 예측해 보세요.
        </p>
        <ol style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li>오른쪽 위의 「미래 가리기」를 껐다 켜면 ③ 비율 표의 어느 칸이 0이 됩니까?</li>
          <li>Q의 둘째 행을 K의 첫째 행과 같은 값(1, 0.2)으로 맞추면, 둘째 토큰이 첫째 토큰을 보는 비율은 어떻게 됩니까?</li>
          <li>아래 "이 셀은 어떻게 나왔나요?"에서 칸 하나를 골라, 네 단계의 중간 값을 순서대로 따라가 보세요.</li>
        </ol>
        <ExactAttentionDemo />
        <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
          <p style={{ margin: '8px 0 0' }}>
            1. 미래 가리기를 켜면 오른쪽 위 세 칸([0][1], [0][2], [1][2])이 0이 됩니다. 첫 토큰은 볼 수 있는 것이 자기 자신뿐이라 100%를 자기에게 줍니다.
            끄면 첫 줄이 41% · 27% · 33%로 퍼집니다. 마지막 줄은 원래 앞을 모두 볼 수 있으므로 그대로입니다.
          </p>
          <p style={{ margin: '8px 0 0' }}>
            2. 50%에서 58%로 오르지만 100%가 되지는 않습니다. 자기 자신의 K와의 점수(0.41)도 첫째 K와의 점수(0.74)와 크게 다르지 않고,
            softmax는 점수 차이가 작으면 비율 차이도 작게 만듭니다. Q의 둘째 행을 같은 방향으로 3배 키워 (3, 0.6)으로 두면 점수 차이가 벌어져 73%가 됩니다.
          </p>
        </details>
      </section>

      <AdvancedSection
        id="attn-code"
        title="코드로 보는 어텐션 · 텐서 shape까지"
        summary="위 네 단계를 실제 구현에 가까운 코드로 옮기고, 줄마다 데이터의 모양(shape)을 적었습니다."
        prereq="행렬 곱 장과 위 네 단계를 읽고 오면 줄마다 어느 단계인지 바로 보입니다."
      >
        <section className="section">
          <p>
            <span className="mono">@</span>는 행렬 곱입니다. 대괄호 안은 데이터의 모양으로,
            <span className="mono"> B</span>는 한 번에 처리하는 문장 수(배치), <span className="mono">T</span>는 토큰 수,
            <span className="mono"> H</span>는 헤드 수(아래에서 다룹니다), <span className="mono">d_model</span>은 토큰 벡터에 든 숫자 개수,
            <span className="mono"> d_head</span>는 헤드 하나가 쓰는 숫자 개수(<span className="mono">d_model ÷ H</span>)입니다.
          </p>
          <pre>{`# 학습 파라미터 (고정): W_Q, W_K, W_V, W_O
# 입력마다 동적으로 계산되는 것: Q, K, V, 그리고 attention 점수

Q = x @ W_Q      # 이 토큰이 '무엇을 찾고 있는가'    · [B, T, H·d_head] (= d_model)
K = x @ W_K      # 다른 토큰이 '무엇을 제공하는가'  · [B, T, kv_heads·d_head] (MHA면 kv_heads = H)
V = x @ W_V      # 실제로 전달할 정보               · K와 같은 shape

# head 축 분리: [B, T, H·d_head] → [B, H, T, d_head]
# (GQA면 K, V는 kv_heads개뿐이고, Q 헤드 여러 개가 같은 K, V를 나눠 씀)
Q, K, V = split_heads(Q), split_heads(K), split_heads(V)

# 스케일된 내적 → causal mask 적용(미래를 -inf로) → softmax → V 가중합
scores = Q @ K.transpose(-1, -2) / sqrt(d_head)   # [B, H, T_q, T_k]
scores = scores.masked_fill(causal_mask == 0, -inf)
attn   = softmax(scores, dim=-1)                    # 각 행의 합=1, 미래 위치=0
out    = attn @ V                                    # [B, H, T_q, d_head]
out    = out.transpose(1, 2).reshape(B, T_q, d_model) @ W_O`}</pre>
          <p>
            마지막 줄의 <span className="mono">W_O</span>는 여러 헤드의 결과를 이어 붙인 뒤 하나의 벡터로 정리하는 행렬입니다.
            <span className="mono"> K.transpose(-1, -2)</span>는 K의 행과 열을 바꾼 것으로, 수식의 Kᵀ에 해당합니다.
          </p>
        </section>
      </AdvancedSection>

      <section id="attn-heatmap" className="section">
        <h2>어텐션 히트맵: 실제 모델은 누구를 보나</h2>
        <p>
          어텐션 비율을 표로 그린 것입니다. <b>행</b>은 지금 둘러보는 토큰, <b>열</b>은 둘러봄을 당하는 토큰이고, 칸이 밝을수록 비율이 큽니다.
          <b> 인과 마스크</b> 때문에 오른쪽 위 삼각형은 늘 비어 있습니다. 그 칸들은 자기보다 뒤에 있는 토큰이기 때문입니다.
        </p>
        <p>
          아래 값은 공개 모델 Qwen2.5-0.5B(24층, 층마다 헤드 14개)에 위 직관 실습의 문장 「{ATTENTION_SAMPLE_TEXT}」를 넣어 미리 뽑은 실제 비율입니다.
          헤드를 바꿔 가며 보세요.
        </p>
        <AttentionHeatmap />
        <ul style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780, marginTop: 14 }}>
          <li><b>헤드마다 패턴이 전혀 다릅니다.</b> 8층 7번 헤드는 비율의 평균 {pct(ATTENTION_SAMPLE_STATS.prevShare)}를 바로 앞 토큰에 줍니다. 9층 7번 헤드는 모든 줄이 첫 토큰 「어」만 봅니다.</li>
          <li>
            <b>비율의 상당 부분이 뜻과 상관없는 첫 토큰에 갑니다.</b> 모든 층·헤드를 평균하면 첫 토큰이 받는 비율이 {pct(ATTENTION_SAMPLE_STATS.avgFirst)}입니다.
            학습된 모델에서 흔한 현상으로, 줄 곳이 마땅치 않은 비율을 첫 토큰에 내려놓는다고 보고 attention sink라고 부릅니다.
            {' '}<a href="https://arxiv.org/abs/2309.17453" target="_blank" rel="noreferrer">관련 연구 · Attention Sinks</a>.
          </li>
        </ul>
        <div className="callout">
          <b>밝은 칸을 ‘판단의 근거’로 바로 읽으면 안 됩니다.</b> 22층 1번 헤드에서 「배」 줄은 「제」와 「에서」를 가장 많이 봅니다.
          「'강에서'를 봤으니 타는 배로 알아들었다」고 읽고 싶어지지만, 이 헤드는 다른 줄도 거의 모두 그 두 칸에 비율을 몰아줍니다(넷째 줄부터 평균 {pct(ATTENTION_SAMPLE_STATS.lateTwo)}).
          비율은 이 층·이 헤드에서 V를 섞는 계수일 뿐이고, 최종 답은 V의 내용, 다른 헤드, 잔차 경로와 뒤쪽 층의 계산에도 달려 있습니다.
          어떤 입력이 답에 영향을 줬는지 확인하려면 해당 정보를 바꿨을 때 출력이 어떻게 달라지는지도 함께 비교해야 합니다.
          {' '}<a href="https://aclanthology.org/N19-1357/" target="_blank" rel="noreferrer">관련 연구 · Attention is not Explanation</a>.
        </div>
      </section>

      <section id="attn-multihead" className="section">
        <h2>여러 헤드: 여러 관점을 동시에</h2>
        <p>
          질문이 하나면 한 번에 한 가지만 찾을 수 있습니다. 그래서 모델은 Q/K/V 세트를 <b>여러 벌</b> 두고 동시에 돌립니다.
          한 벌을 <b>헤드(head)</b>라고 부릅니다. 헤드마다 서로 다른 것을 찾고, 그 결과들을 이어 붙인 뒤
          행렬 <span className="mono">W_O</span>를 곱해 다시 벡터 하나로 정리합니다.
          위 히트맵의 모델은 층마다 헤드가 14개, Llama 3 70B는 <b>64개</b>입니다.
        </p>
        <div className="callout">
          <b>"이 헤드는 문법, 저 헤드는 대명사 매칭"</b> 같은 설명은 <b>직관용 비유</b>입니다.
          위 히트맵처럼 「바로 앞 토큰 보기」같이 단순한 패턴은 알아보기 쉽지만, 대부분의 헤드는 무엇을 하는지 이름 붙이기 어렵고
          여러 역할이 섞이거나 겹칩니다. 헤드가 하는 일을 밝히는 연구(해석 가능성, mechanistic interpretability)는 아직 활발히 진행 중입니다.
          "여러 관점을 병렬로 뽑는다"까지가 안전한 표현입니다.
        </div>
      </section>

      <section id="attn-kv-cache" className="section">
        <h2>한 번 만든 K, V는 저장해 둔다: KV 캐시와 GQA</h2>
        <p>
          모델은 토큰을 하나씩 만들어 뒤에 붙입니다. 새 토큰이 붙어도 <b>동일한 모델·앞부분 토큰·위치 조건에서는 앞 토큰들의 K와 V를 재사용할 수 있습니다.</b>
          앞 토큰은 뒤를 보지 않기 때문입니다(인과 마스크). 그래서 한 번 계산한 K, V를 저장해 두고 다음 토큰을 만들 때 다시 씁니다.
          이 저장소가 <Term id="kv-cache">KV 캐시</Term>입니다.
        </p>
        <p>
          KV 캐시는 토큰이 늘 때마다, 그리고 K/V를 가진 헤드가 많을수록 커집니다.
          그래서 최근 모델은 Q는 헤드마다 따로 두되, <b>K와 V는 여러 헤드가 나눠 쓰게</b> 합니다.
          이 방식이 <b>GQA(Grouped-Query Attention)</b>이고, 헤드마다 K/V를 따로 두는 원래 방식은 MHA(Multi-Head Attention)입니다.
          Llama 3 70B는 Q 헤드 64개가 K/V 8벌을 나눠 써서, KV 캐시가 MHA일 때의 <b>1/8</b>입니다.
          아래 그림에서 두 방식을 바꿔 보세요.
        </p>
        <MultiHeadDiagram />
        <pre>{`KV 캐시 크기 = 2(K와 V) × 층 수 × kv_heads × d_head × 토큰 수 × 값 하나의 바이트(fp16이면 2)

# Llama 3 8B: 32층, kv_heads = 8, d_head = 128
2 × 32 × 8 × 128 × 2바이트 = 토큰당 128 KiB → 4,096토큰이면 0.5 GiB, 131,072토큰이면 16 GiB

# Llama 3 70B: 80층, d_head = 128
GQA (kv_heads = 8)  : 2 × 80 ×  8 × 128 × 2바이트 = 토큰당 320 KiB → 8,192토큰이면 2.5 GiB
MHA였다면 (64)      : 2 × 80 × 64 × 128 × 2바이트 = 토큰당 2.5 MiB → 8,192토큰이면 20 GiB`}</pre>
        <p>
          <ChapterRef id="memory" />에서 본 「8B 모델, 4천 토큰이면 약 0.5 GB, 13만 토큰이면 약 16 GB」가 바로 첫 줄의 계산입니다.
          식에 Q 헤드 수는 나오지 않습니다. 캐시에 저장되는 것은 K와 V뿐이라 크기는 <span className="mono">kv_heads</span>에만 비례하고,
          그래서 64 → 8이면 정확히 1/8이 됩니다.
        </p>
        <div className="callout">
          <b>캐시는 문맥에 묶인 계산 기록입니다.</b> 앞부분의 지시나 문서를 바꾸면 그 지점 이후의 K/V도 다시 계산해야 합니다.
          모델을 바꾸거나 토큰 위치를 옮긴 뒤에 기존 값을 그대로 쓸 수도 없습니다.
          이는 모델이 새 지식을 가중치에 학습했다는 뜻과 다릅니다.
        </div>
      </section>

      <section id="attn-complexity" className="section">
        <h2>왜 프롬프트가 길수록 느린가</h2>
        <p>
          토큰이 N개면, 토큰마다 자기 앞의 토큰 전부와 점수를 매깁니다. 점수를 매길 <b>쌍의 수가 대략 N × N</b>입니다.
          다른 조건이 같으면 이 어텐션 계산량은 길이가 2배일 때 약 4배, 4배일 때 약 16배가 됩니다. 이렇게 길이의 제곱으로 느는 것을 <span className="mono">O(N²)</span>라고 씁니다.
        </p>
        <p>다만 응답은 두 단계로 만들어지고, 단계마다 느려지는 방식이 다릅니다.</p>
        <ul style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li>
            <b>프롬프트 읽기(<Term id="prefill">prefill</Term>)</b> — 입력 전체를 한꺼번에 처리하며 모든 토큰의 K, V를 만듭니다.
            위의 N × N 계산이 여기서 일어납니다. 그래서 프롬프트가 길수록 <b>첫 토큰이 나올 때까지의 시간(TTFT)</b>이 길어집니다.
          </li>
          <li>
            <b>한 토큰씩 쓰기(<Term id="decode">decode</Term>)</b> — 새 토큰의 Q·K·V를 만들고, 새 Q로 캐시의 K와 현재 K에 점수를 매깁니다. 새 K·V는 캐시에 추가합니다.
            토큰 하나에 드는 계산은 N에 비례합니다(<span className="mono">O(N)</span>). 계산은 적지만 KV 캐시가 커질수록 읽어 올 양이 늘어,
            <b> 토큰 사이의 간격(TPOT)</b>이 조금씩 길어집니다.
          </li>
        </ul>
        <ComplexityChart />
        <p className="dim">
          이 비교는 모든 앞 토큰을 보는 어텐션의 계산량입니다. 전체 응답 시간에는 MLP·가중치 읽기·배치·캐시 적중도 영향을 줍니다.
          따라서 프롬프트가 2배 길다고 실제 대기 시간이 반드시 4배인 것은 아닙니다. 지역 어텐션처럼 일부 위치만 보는 구조는 별도로 계산해야 합니다.
        </p>
      </section>

      <AdvancedSection
        id="attn-hardware"
        title="하드웨어에서 보면: 계산이 막히는 곳, 메모리가 막히는 곳"
        summary="prefill과 decode가 GPU에서 서로 다른 한계에 걸리는 이유와, FlashAttention이 줄이는 것."
        prereq="메모리 계층 장의 심화(Decode에서 왜 매 스텝 HBM을 다시 읽는가)를 보고 오면 잘 읽힙니다."
      >
        <section className="section">
          <ul style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
            <li>
              <b>Prefill은 계산량이 한계가 되는 경우가 많습니다(compute-bound).</b> 큰 행렬 곱을 한꺼번에 돌리므로 GPU가 초당 할 수 있는 곱셈 수가 속도를 정합니다.
            </li>
            <li>
              <b>작은 배치의 decode는 메모리 읽기가 한계가 되기 쉽습니다(memory-bound).</b> 계산은 적지만, 토큰 하나를 만들 때마다
              모델 가중치와 KV 캐시를 HBM에서 다시 읽어야 합니다. 그래서 메모리를 읽어 오는 속도(대역폭)가 속도를 정합니다.
            </li>
            <li>
              <b>FlashAttention</b> 같은 기법은 N × N 점수표를 통째로 메모리에 올려 두지 않게 해서 <b>메모리 사용을 O(N)</b>까지 줄입니다.
              이 전체 어텐션의 연산량 자체는 여전히 O(N²)입니다.
              {' '}<a href="https://arxiv.org/abs/2205.14135" target="_blank" rel="noreferrer">원 논문 · FlashAttention</a>.
            </li>
          </ul>
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="attention"
        questions={[
          {
            q: '학습된 행렬 W_Q, W_K와, 계산 결과인 Q, K의 관계로 옳은 것은?',
            options: [
              'W_Q, W_K는 입력이 들어올 때마다 새로 학습되고, Q와 K는 한 번 정해지면 고정된다',
              'W_Q, W_K는 학습이 끝나면 고정되고, Q와 K는 입력 x에서 매번 새로 계산된다',
              'Q는 W_Q와, K는 W_K와 같은 값이며 같은 텐서를 이름만 다르게 부르는 것이다',
              'W_Q, W_K와 Q, K 모두 학습이 끝나면 고정되어 어떤 입력에도 같은 값이다',
            ],
            answer: 1,
            explain: 'W_Q, W_K, W_V는 학습이 끝나면 고정됩니다. Q, K, V는 이 행렬과 입력 x를 곱해 입력이 들어올 때마다 새로 만들어집니다.',
            review: { label: '질문 · 이름표 · 내용: Q, K, V', href: 'attn-qkv' },
          },
          {
            q: 'Llama 3 70B는 Q 헤드 64개, K/V 헤드 8개입니다. 같은 컨텍스트에서 MHA(Q 64, K/V 64) 대비 KV 캐시 크기 비율은?',
            options: ['같음', '1/2', '1/4', '1/8'],
            answer: 3,
            explain: 'KV 캐시 크기 = 2 × 층 수 × kv_heads × d_head × 토큰 수 × 바이트. Q 헤드 수는 식에 없고 kv_heads에만 비례하므로 64 → 8이면 정확히 1/8입니다.',
            review: { label: 'KV 캐시와 GQA', href: 'attn-kv-cache' },
          },
          {
            q: '미래 가리기(causal mask)는 어느 시점에 적용하는가?',
            options: [
              'softmax 이전에, 미래 위치의 점수를 −∞로 채운다',
              'softmax 이후에, 비율 표의 미래 위치에 0을 곱해 지운다',
              'V를 섞은 뒤에, 출력 벡터에서 미래 토큰의 몫을 빼 준다',
              'softmax 전과 후 어느 쪽에 적용해도 최종 결과는 같다',
            ],
            answer: 0,
            explain: 'softmax 이전에 −∞로 채워야 그 자리의 비율이 정확히 0이 되고 나머지의 합이 1로 유지됩니다. 나중에 0을 곱하면 남은 비율의 합이 1보다 작아지고, V를 섞은 뒤에는 이미 섞인 미래 정보를 떼어 낼 수 없습니다.',
            review: { label: '네 단계 · 미래 가리기', href: 'attn-qkv' },
          },
        ]}
      />
    </>
  )
}

// 설명용 예시. 숫자는 실제 모델에서 잰 값이 아니라 "앞 토큰에 따라 비율이 달라진다"를 보여 주려고 정한 값이다.
const INTUITION_EXAMPLES = [
  {
    key: 'boat',
    label: '강에서 … 배를',
    before: [
      { tok: '어제', w: 0.05 },
      { tok: '강에서', w: 0.45 },
      { tok: '낚시하다', w: 0.3 },
    ],
    focus: { tok: '배를', w: 0.2 },
    after: '탔다',
    result: '"강에서", "낚시하다"의 정보가 많이 섞여, 타는 배 쪽 벡터가 됩니다.',
  },
  {
    key: 'belly',
    label: '굶었더니 … 배가',
    before: [
      { tok: '점심을', w: 0.35 },
      { tok: '굶었더니', w: 0.4 },
      { tok: '너무', w: 0.05 },
    ],
    focus: { tok: '배가', w: 0.2 },
    after: '고프다',
    result: '"점심을", "굶었더니"의 정보가 많이 섞여, 신체의 배 쪽 벡터가 됩니다.',
  },
]

function AttentionIntuition() {
  const [key, setKey] = useState(INTUITION_EXAMPLES[0].key)
  const ex = INTUITION_EXAMPLES.find((e) => e.key === key) ?? INTUITION_EXAMPLES[0]
  const rows = [...ex.before, ex.focus]

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>같은 "배", 다른 문장</div>
          <div className="dim" style={{ fontSize: 13 }}>
            "배" 토큰이 자기 앞의 토큰들에서 정보를 얼마씩 가져오는지 봅니다. 설명을 위해 단어 하나를 토큰 하나로 봤습니다.
          </div>
        </div>
        <div className="hstack">
          {INTUITION_EXAMPLES.map((e) => (
            <button key={e.key} className={e.key === key ? 'primary' : ''} aria-pressed={e.key === key} onClick={() => setKey(e.key)}>
              {e.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        {rows.map((r, i) => {
          const isFocus = i === rows.length - 1
          return (
            <div key={r.tok} style={{ display: 'grid', gridTemplateColumns: '84px 1fr 44px', alignItems: 'center', gap: 10 }}>
              <div style={{ fontSize: 14, fontWeight: isFocus ? 700 : 400, color: isFocus ? 'var(--accent)' : 'var(--text)' }}>
                {r.tok}
              </div>
              <div style={{ height: 14, background: '#040907', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${r.w * 100}%`, height: '100%', background: '#00ffb0', opacity: 0.35 + r.w, borderRadius: 4 }} />
              </div>
              <div className="mono" style={{ fontSize: 12, textAlign: 'right' }}>{Math.round(r.w * 100)}%</div>
            </div>
          )
        })}
        <div style={{ display: 'grid', gridTemplateColumns: '84px 1fr 44px', alignItems: 'center', gap: 10 }}>
          <div className="mute" style={{ fontSize: 14 }}>{ex.after}</div>
          <div className="mute" style={{ fontSize: 12 }}>뒤에 오는 토큰이라 볼 수 없습니다 (미래 가리기)</div>
          <div className="mono mute" style={{ fontSize: 12, textAlign: 'right' }}>0%</div>
        </div>
      </div>

      <div className="hstack" style={{ marginTop: 14, flexWrap: 'wrap' }}>
        <span className="chip">비율의 합 = 100%</span>
      </div>
      <div style={{ fontSize: 14, marginTop: 10, color: 'var(--accent)' }}>→ {ex.result}</div>
      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        비율은 <b>설명용으로 정한 숫자</b>입니다. 실제 모델의 비율은 학습된 가중치에서 나오고, 이렇게 깔끔하게 해석되지 않는 경우가 많습니다.
        초록색 글자의 줄은 "배" 자신입니다. 토큰은 자기 자신도 둘러볼 대상에 넣습니다.
      </div>
    </div>
  )
}


function MultiHeadDiagram() {
  const [mode, setMode] = useState<'mha' | 'gqa'>('gqa')
  const numHeads = 8
  const kvHeads = mode === 'mha' ? 8 : 2

  const headColors = ['#00ffb0', '#b8b2fc', '#f2af55', '#ff9fa9', '#51cff3', '#bbaffd', '#00ffb0', '#fda581']

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>MHA와 GQA: K/V를 몇 벌 두나</div>
          <div className="dim" style={{ fontSize: 13 }}>
            같은 입력 x에서 헤드마다 다른 W_Q, W_K, W_V로 Q, K, V를 만들어 <b>헤드 여러 개</b>를 동시에 돌리고, 결과를 이어 붙인 뒤 W_O로 다시 벡터 하나로 정리합니다.
          </div>
        </div>
        <div className="hstack">
          <button className={mode === 'mha' ? 'primary' : ''} aria-pressed={mode === 'mha'} onClick={() => setMode('mha')}>MHA</button>
          <button className={mode === 'gqa' ? 'primary' : ''} aria-pressed={mode === 'gqa'} onClick={() => setMode('gqa')}>GQA (K/V 2벌)</button>
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>입력 x [토큰 수, d]</div>
      <div style={{ height: 18, background: 'linear-gradient(90deg, #b8b2fc, #bbaffd)', borderRadius: 4 }} />

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>
        Q 헤드 {numHeads}개 · K/V {kvHeads}벌
        <span className="mute mha-scroll-hint"> · 좁은 화면에서는 옆으로 스와이프하세요</span>
      </div>
      <div className="mha-scroll">
        <div className="mha-heads">
          {Array.from({ length: numHeads }, (_, i) => {
            const kvGroup = Math.floor(i / (numHeads / kvHeads))
            const color = headColors[i]
            const kvColor = headColors[kvGroup * (numHeads / kvHeads)]
            return (
              <div key={i} className="mha-head-card">
                <div className="mono mute mha-head-label">헤드 {i}</div>
                <div style={{ height: 12, background: color, borderRadius: 3, marginBottom: 3 }} />
                <div className="mono mute mha-head-label" style={{ fontSize: 11 }}>Q</div>
                <div style={{ height: 12, background: kvColor, borderRadius: 3, marginTop: 6, opacity: mode === 'gqa' ? 0.6 : 1 }} />
                <div className="mono mute mha-head-label" style={{ fontSize: 11 }}>K/V{mode === 'gqa' ? ` (묶음 ${kvGroup})` : ''}</div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>헤드별 결과 → 이어 붙이기 → W_O</div>
      <div className="mha-scroll">
        <div className="mha-concat">
          {Array.from({ length: numHeads }, (_, i) => (
            <div key={i} style={{ height: 16, background: headColors[i], opacity: 0.6, borderRadius: 2 }} />
          ))}
        </div>
      </div>
      <div style={{ height: 4 }} />
      <div style={{ height: 18, background: 'linear-gradient(90deg, #00ffb055, #00ffb0)', borderRadius: 4 }} />
      <div className="mono dim" style={{ fontSize: 11, marginTop: 6 }}>출력 [토큰 수, d]</div>

      <div className="hstack" style={{ marginTop: 14 }}>
        <span className="chip">Q 헤드: {numHeads}</span>
        <span className="chip">K/V: {kvHeads}벌</span>
        <span className="chip" style={{ color: mode === 'gqa' ? 'var(--accent)' : 'var(--text-mute)' }}>
          KV 캐시 크기: {mode === 'gqa' ? `${Math.round((kvHeads / numHeads) * 100)}%` : '100%'}
        </span>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        {mode === 'mha'
          ? 'MHA: 헤드마다 자기 K, V를 둡니다. 표현력은 조금 더 좋지만 KV 캐시가 가장 큽니다.'
          : 'GQA: Q 헤드 여러 개가 K/V 한 벌을 나눠 씁니다. Llama 3 70B는 Q 헤드 64개가 K/V 8벌을 나눠 써 KV 캐시가 1/8입니다.'}
      </div>
    </div>
  )
}

// —— 작은 크기의 정확한 attention 계산 데모 ——
// T=3, d_head=2, single head. 사용자가 Q,K,V의 값을 조정하며 QK^T→/sqrt(d)→mask→softmax→attn@V→W_O 를 확인.
function ExactAttentionDemo() {
  const T = 3
  const dHead = 2
  const [q, setQ] = useState<number[][]>([
    [1, 0],
    [0.6, 0.5],
    [0.1, 0.9],
  ])
  const [k, setK] = useState<number[][]>([
    [1, 0.2],
    [0.4, 0.9],
    [0.7, 0.8],
  ])
  const [v, setV] = useState<number[][]>([
    [1, 0],
    [0, 1],
    [0.5, 0.5],
  ])
  const [applyMask, setApplyMask] = useState(true)
  const [inspect, setInspect] = useState<{ i: number; j: number }>({ i: 1, j: 0 })

  // scores = Q @ K^T / sqrt(d_head)
  const raw = useMemo(() => {
    const s: number[][] = Array.from({ length: T }, () => Array(T).fill(0))
    for (let i = 0; i < T; i++)
      for (let j = 0; j < T; j++) {
        let sum = 0
        for (let m = 0; m < dHead; m++) sum += q[i][m] * k[j][m]
        s[i][j] = sum / Math.sqrt(dHead)
      }
    return s
  }, [q, k])

  const masked = useMemo(() => {
    if (!applyMask) return raw
    return raw.map((row, i) => row.map((v, j) => (j > i ? -Infinity : v)))
  }, [raw, applyMask])

  const attn = useMemo(() => {
    return masked.map((row) => {
      const finiteMax = Math.max(...row.filter((x) => Number.isFinite(x)))
      const exps = row.map((x) => (Number.isFinite(x) ? Math.exp(x - finiteMax) : 0))
      const sum = exps.reduce((a, b) => a + b, 0)
      return exps.map((e) => e / sum)
    })
  }, [masked])

  // out = attn @ V   shape [T, d_head]
  const out = useMemo(() => {
    return attn.map((row) =>
      Array.from({ length: dHead }, (_, m) => row.reduce((s, w, j) => s + w * v[j][m], 0)),
    )
  }, [attn, v])

  // W_O identity in this demo (d_head→d_model with d_model = d_head)
  const rowSum = (row: number[]) => row.reduce((s, x) => s + x, 0)

  const renderMatrix = (
    name: string,
    m: number[][],
    color: string,
    editable?: (i: number, j: number, val: number) => void,
    highlight?: (i: number, j: number) => boolean,
  ) => (
    <div>
      <div className="mono dim" style={{ fontSize: 11, marginBottom: 4 }}>{name}</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${m[0].length}, 44px)`, gap: 3 }}>
        {m.flatMap((row, i) =>
          row.map((val, j) => {
            const hot = highlight?.(i, j)
            const display = Number.isFinite(val) ? val.toFixed(2) : '−∞'
            if (editable) {
              return (
                <input aria-label={`${i + 1}행 ${j + 1}열 값`}
                  key={`${i}-${j}`}
                  type="number"
                  step="0.1"
                  value={val}
                  onChange={(e) => editable(i, j, Number(e.target.value))}
                  style={{
                    width: 44, height: 30,
                    textAlign: 'center', padding: 0,
                    fontSize: 12, fontFamily: 'var(--mono)',
                    background: hot ? '#050a08' : 'var(--bg-elev)',
                    borderColor: hot ? color : 'var(--border)',
                  }}
                />
              )
            }
            return (
              <div
                key={`${i}-${j}`}
                title={String(val)}
                style={{
                  width: 44, height: 30,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontFamily: 'var(--mono)',
                  background: hot ? '#050a08' : '#040907',
                  color: hot ? color : Number.isFinite(val) ? 'var(--text)' : 'var(--text-mute)',
                  border: `1px solid ${hot ? color : 'var(--border)'}`,
                  borderRadius: 4,
                }}
              >
                {display}
              </div>
            )
          }),
        )}
      </div>
    </div>
  )

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>작은 어텐션 계산 (토큰 3개 · 벡터당 숫자 2개 · 헤드 1개)</div>
          <div className="dim" style={{ fontSize: 13 }}>
            Q, K, V의 숫자를 바꾸면 점수 → 미래 가리기 → 비율 → 내용 섞기 결과가 즉시 갱신됩니다. 흉내가 아니라 <b>실제 수식</b>으로 계산합니다.
          </div>
        </div>
        <label className="hstack" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={applyMask} onChange={(e) => setApplyMask(e.target.checked)} />
          <span style={{ fontSize: 12 }}>미래 가리기 <span className="mono">(causal mask)</span></span>
        </label>
      </div>

      <div className="hstack" style={{ gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {renderMatrix('Q · 질문 (행 = 토큰)', q, '#00ffb0', (i, j, val) => {
          const next = q.map((r) => r.slice())
          next[i][j] = val
          setQ(next)
        })}
        {renderMatrix('K · 이름표', k, '#b8b2fc', (i, j, val) => {
          const next = k.map((r) => r.slice())
          next[i][j] = val
          setK(next)
        })}
        {renderMatrix('V · 내용', v, '#f2af55', (i, j, val) => {
          const next = v.map((r) => r.slice())
          next[i][j] = val
          setV(next)
        })}
      </div>

      <div className="hstack" style={{ gap: 24, marginTop: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {renderMatrix('① 점수 = Q·K ÷ √d', raw, '#00ffb0')}
        {renderMatrix(applyMask ? '② 미래 가리기' : '② 가리기 끔', masked, '#bbaffd')}
        {renderMatrix('③ 비율 = softmax(행)', attn, '#00ffb0', undefined, (_i, _j) => false)}
      </div>

      <div className="hstack" style={{ gap: 24, marginTop: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {renderMatrix('④ 결과 = 비율 × V 의 합', out, '#f2af55')}
        <div className="mono" style={{ fontSize: 12, lineHeight: 1.9, alignSelf: 'center' }}>
          <div className="dim" style={{ marginBottom: 6 }}>확인: 각 행의 비율 합은 1</div>
          {attn.map((row, i) => (
            <div key={i}>
              토큰 {i} 행의 합 ={' '}
              <span className="accent">{rowSum(row).toFixed(4)}</span>{' '}
              (기대 = 1.0000)
            </div>
          ))}
          {applyMask && (
            <div style={{ marginTop: 6, color: 'var(--warn)' }}>
              미래 가리기 확인: 대각선 오른쪽 위(자기보다 뒤 토큰) 칸의 비율이 <b>정확히 0</b>이어야 합니다.
            </div>
          )}
        </div>
      </div>

      <OneCellCalculator
        q={q}
        k={k}
        v={v}
        masked={masked}
        attn={attn}
        out={out}
        applyMask={applyMask}
        dHead={dHead}
        T={T}
        inspect={inspect}
        onInspect={setInspect}
      />

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        · 이 데모는 헤드가 하나라 <b>W_O</b>(헤드들의 결과를 정리하는 행렬)를 생략했습니다. 실제 모델은 여러 헤드의 결과를 이어 붙인 뒤 W_O를 곱합니다.<br />
        · Q, K, V의 부호와 크기를 바꿔 보세요. 비율이 한 토큰에 몰리거나 고르게 퍼지는 것이 바로 보입니다.
      </div>
    </div>
  )
}

/**
 * "이 셀은 어떻게 나왔나요?" — attention 행렬의 셀 하나를 골라 dot product → scale → mask → softmax → V 가중합 순서로
 * 계산 과정을 단계별로 풀어 보여준다. 상위 데모와 같은 Q, K, V 값을 그대로 사용해 수치가 항상 일치한다.
 */
function OneCellCalculator({
  q,
  k,
  v,
  masked,
  attn,
  out,
  applyMask,
  dHead,
  T,
  inspect,
  onInspect,
}: {
  q: number[][]
  k: number[][]
  v: number[][]
  masked: number[][]
  attn: number[][]
  out: number[][]
  applyMask: boolean
  dHead: number
  T: number
  inspect: { i: number; j: number }
  onInspect: (v: { i: number; j: number }) => void
}) {
  const { i, j } = inspect
  const isMasked = applyMask && j > i
  const dot = q[i].reduce((s, qi, m) => s + qi * k[j][m], 0)
  const scaled = dot / Math.sqrt(dHead)
  const finalScore = isMasked ? -Infinity : scaled
  const attnRow = attn[i]
  const outRow = out[i]

  const rowLabel = `attn[${i}][${j}]`
  const scoreFmt = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : '−∞')

  return (
    <div className="one-cell">
      <div className="one-cell-head">
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>이 셀은 어떻게 나왔나요? · 단계별 계산</div>
          <div className="dim" style={{ fontSize: 13 }}>
            {rowLabel} 칸 하나를 골라 <b>점수 → √d로 나눔 → 미래 가리기 → 비율 → 내용 섞기</b>까지의
            중간 값을 한 화면에서 확인합니다. 위 Q/K/V를 편집하면 아래 값도 즉시 갱신됩니다.
          </div>
        </div>
      </div>

      <div className="mono mute one-cell-eyebrow">칸 선택 (i = 둘러보는 토큰, j = 둘러봄을 당하는 토큰)</div>
      <div className="one-cell-grid" role="group" aria-label="어텐션 행렬 셀 선택">
        {Array.from({ length: T }, (_, ri) =>
          Array.from({ length: T }, (_, cj) => {
            const active = ri === i && cj === j
            const cellMasked = applyMask && cj > ri
            const val = attn[ri][cj]
            return (
              <button
                key={`${ri}-${cj}`}
                type="button"
                aria-pressed={active}
                aria-label={cellMasked ? `${ri}행 ${cj}열, 가려짐` : `${ri}행 ${cj}열, 비율 ${(val * 100).toFixed(0)}%`}
                className={`one-cell-cell${active ? ' active' : ''}${cellMasked ? ' masked' : ''}`}
                onClick={() => onInspect({ i: ri, j: cj })}
              >
                <span className="mono one-cell-cell-idx">
                  [{ri}][{cj}]
                </span>
                <span className="one-cell-cell-val">{cellMasked ? '—' : `${(val * 100).toFixed(0)}%`}</span>
              </button>
            )
          }),
        )}
      </div>

      <ol className="one-cell-steps">
        <li>
          <div className="mono one-cell-step-idx">01</div>
          <div>
            <div className="one-cell-step-title">점수: Q[{i}]와 K[{j}]를 같은 자리끼리 곱해 더하기 (내적)</div>
            <div className="mono one-cell-step-body">
              {q[i]
                .map((qi, m) => `${qi.toFixed(2)}·${k[j][m].toFixed(2)}`)
                .join(' + ')}
              {' = '}
              <b className="accent">{dot.toFixed(3)}</b>
            </div>
          </div>
        </li>
        <li>
          <div className="mono one-cell-step-idx">02</div>
          <div>
            <div className="one-cell-step-title">÷ √d (숫자 개수가 많아도 점수가 너무 커지지 않게)</div>
            <div className="mono one-cell-step-body">
              {dot.toFixed(3)} ÷ √{dHead} ≈ <b className="accent">{scaled.toFixed(3)}</b>
            </div>
          </div>
        </li>
        <li className={isMasked ? 'one-cell-step-warn' : ''}>
          <div className="mono one-cell-step-idx">03</div>
          <div>
            <div className="one-cell-step-title">
              미래 가리기 · j &gt; i (뒤 토큰)이면 −∞로 대체
            </div>
            <div className="mono one-cell-step-body">
              j={j}, i={i} → {isMasked ? '미래 위치 → −∞ (softmax 후 0)' : '통과'} ·{' '}
              가린 뒤 점수 = <b className="accent">{scoreFmt(finalScore)}</b>
            </div>
          </div>
        </li>
        <li>
          <div className="mono one-cell-step-idx">04</div>
          <div>
            <div className="one-cell-step-title">
              비율로 바꾸기 · 행 전체에 softmax
            </div>
            <div className="mono one-cell-step-body">
              가린 뒤 이 줄 = [{masked[i].map(scoreFmt).join(', ')}]<br />
              softmax = [{attnRow.map((a) => a.toFixed(3)).join(', ')}] · 합 ={' '}
              <b className="accent">{attnRow.reduce((a, b) => a + b, 0).toFixed(3)}</b>
              <br />
              <b>{rowLabel}</b> = <b className="accent">{attnRow[j].toFixed(3)}</b>
            </div>
          </div>
        </li>
        <li>
          <div className="mono one-cell-step-idx">05</div>
          <div>
            <div className="one-cell-step-title">내용 섞기 · 비율 × V 의 합 → out[{i}]</div>
            <div className="mono one-cell-step-body">
              out[{i}] = Σⱼ attn[{i}][j] · V[j] = [{outRow.map((o) => o.toFixed(3)).join(', ')}]
              <br />
              위 attn[{i}][{j}] = {attnRow[j].toFixed(3)}가 V[{j}] = [{v[j].map((x) => x.toFixed(2)).join(', ')}]에
              곱해져 이 행의 일부를 이룹니다.
            </div>
          </div>
        </li>
      </ol>
    </div>
  )
}

function ComplexityChart() {
  const W = 640
  const H = 260
  const padL = 60
  const padR = 40
  const padT = 20
  const padB = 44

  const maxN = 16
  const prefill = (n: number) => n * n
  const decode = (n: number) => n

  const maxY = prefill(maxN)
  const toX = (n: number) => padL + (n / maxN) * (W - padL - padR)
  const toY = (v: number) => H - padB - (v / maxY) * (H - padT - padB)

  const prefillPath = Array.from({ length: maxN + 1 }, (_, i) => `${i === 0 ? 'M' : 'L'}${toX(i)} ${toY(prefill(i))}`).join(' ')
  const decodePath = Array.from({ length: maxN + 1 }, (_, i) => `${i === 0 ? 'M' : 'L'}${toX(i)} ${toY(decode(i))}`).join(' ')

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>어텐션 점수 계산만 떼어 보면</div>
      <div className="dim" style={{ fontSize: 13, marginBottom: 12 }}>
        토큰 쌍에 점수를 매기는 계산만 그린 그래프입니다. 프롬프트 읽기(prefill)는 길이 N의 제곱 <b>O(N²)</b>에, 한 토큰씩 쓰기(decode)는 토큰 하나당 N <b>O(N)</b>에 비례합니다.
        길이 4배 → 이 계산은 prefill 16배, decode 4배. MLP처럼 토큰 수에 비례하는 나머지 계산은 그리지 않았습니다.
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="시퀀스 길이에 따라 어텐션 점수 항의 계산량이 늘어나는 그래프" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 540, width: '100%', maxWidth: 780 }}>
          {/* grid */}
          {[0, 4, 8, 12, 16].map((n) => (
            <g key={n}>
              <line x1={toX(n)} y1={padT} x2={toX(n)} y2={H - padB} stroke="#040907" />
              <text x={toX(n)} y={H - padB + 14} textAnchor="middle" fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">{n}k</text>
            </g>
          ))}
  
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#1a4434" />
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#1a4434" />
  
          {/* decode line */}
          <path d={decodePath} fill="none" stroke="#00ffb0" strokeWidth="2.5" />
          <text x={toX(maxN) - 10} y={toY(decode(maxN)) - 10} fill="#00ffb0" fontSize="12" textAnchor="end">
            한 토큰 쓰기(decode) · O(N)
          </text>
  
          {/* prefill curve */}
          <path d={prefillPath} fill="none" stroke="#ff9fa9" strokeWidth="2.5" />
          <text x={toX(maxN) - 10} y={toY(prefill(maxN)) + 16} fill="#ff9fa9" fontSize="12" textAnchor="end">
            프롬프트 읽기(prefill) · O(N²)
          </text>
  
          {/* markers */}
          {[4, 8, 16].map((n) => (
            <g key={`m${n}`}>
              <circle cx={toX(n)} cy={toY(prefill(n))} r="4" fill="#ff9fa9" />
              <circle cx={toX(n)} cy={toY(decode(n))} r="4" fill="#00ffb0" />
            </g>
          ))}
  
          {/* axis labels */}
          <text x={(W + padL) / 2} y={H - 8} textAnchor="middle" fill="#b6bfc4" fontSize="12">
            컨텍스트 길이 N (천 토큰)
          </text>
          <text
            x={-H / 2}
            y={16}
            transform="rotate(-90)"
            textAnchor="middle"
            fill="#b6bfc4"
            fontSize="12"
          >
            점수 계산의 상대 연산량
          </text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 10 }}>
        <span className="chip" style={{ color: '#ff9fa9', borderColor: '#ff9fa955' }}>
          프롬프트 읽기 점수 계산 4k → 16k: <b>16×</b>
        </span>
        <span className="chip" style={{ color: '#00ffb0', borderColor: '#00ffb055' }}>
          한 토큰 쓰기의 KV 읽기 4k → 16k: <b>4×</b>
        </span>
      </div>

      <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
        전체 시간이 16배가 되는 것은 아닙니다. 수천 토큰에서는 MLP 같은 나머지 계산(decode에서는 가중치 읽기)이 훨씬 커서
        전체는 길이에 대체로 비례하고, 128k처럼 아주 긴 컨텍스트에서 이 제곱 항이 첫 토큰 시간을 눈에 띄게 끌어올립니다.
      </div>
    </div>
  )
}

function pct(x: number) {
  return `${Math.round(x * 100)}%`
}

const HEATMAP_VIEW_INFO: Record<AttentionViewKey, { label: string; note: string }> = {
  prev: { label: '바로 앞 토큰 · 8층 7번', note: '거의 모든 줄이 자기 바로 앞 토큰에 비율을 몰아줍니다. 대각선 바로 아래 칸이 밝습니다.' },
  first: { label: '첫 토큰 · 9층 7번', note: '모든 줄이 첫 토큰에 100%를 줍니다. 이 헤드는 이 문장에서 사실상 아무 정보도 섞지 않습니다.' },
  late: { label: '뒤쪽 층 · 22층 1번', note: '대부분의 줄이 「제」와 「에서」 두 칸에 비율을 나눠 줍니다. 「배」 줄도 다른 줄과 거의 같습니다.' },
  avg: { label: `모든 헤드 평균`, note: `24층 × 14헤드 = 336개 헤드의 평균입니다. 첫 열(첫 토큰)이 가장 밝습니다.` },
}

function AttentionHeatmap() {
  const [viewKey, setViewKey] = useState<AttentionViewKey>('prev')
  const view = ATTENTION_SAMPLE_VIEWS.find((v) => v.key === viewKey) ?? ATTENTION_SAMPLE_VIEWS[0]
  const tokens = ATTENTION_SAMPLE_TOKENS
  const n = tokens.length

  return (
    <div className="card padded">
      <div className="hstack" role="group" aria-label="헤드 고르기" style={{ flexWrap: 'wrap' }}>
        {ATTENTION_SAMPLE_VIEWS.map((v) => (
          <button key={v.key} className={v.key === viewKey ? 'primary' : ''} aria-pressed={v.key === viewKey} onClick={() => setViewKey(v.key)}>
            {HEATMAP_VIEW_INFO[v.key].label}
          </button>
        ))}
      </div>
      <div className="dim" style={{ fontSize: 13, marginTop: 10 }}>{HEATMAP_VIEW_INFO[viewKey].note}</div>

      <div className="hscroll-inner attention-heatmap-scroll" tabIndex={0} role="region" aria-label="어텐션 비율 표 · 좌우로 스크롤할 수 있어요">
        <div style={{ display: 'grid', gridTemplateColumns: `56px repeat(${n}, minmax(30px, 40px))`, marginTop: 16, gap: 2, width: 'max-content' }}>
          <div />
          {tokens.map((t, i) => (
            <div key={i} className="mono" style={{ fontSize: 11, color: 'var(--text-mute)', textAlign: 'center', paddingBottom: 2 }}>
              {t}
            </div>
          ))}
          {tokens.map((rowTok, i) => (
            <div key={i} style={{ display: 'contents' }}>
              <div className="mono" style={{ fontSize: 11, color: 'var(--text-dim)', textAlign: 'right', paddingRight: 6, alignSelf: 'center', whiteSpace: 'nowrap' }}>
                {rowTok} →
              </div>
              {tokens.map((colTok, j) => {
                const val = view.rows[i][j]
                const isMasked = j > i
                return (
                  <div
                    key={j}
                    title={isMasked ? `${rowTok} → ${colTok}: 가려짐` : `${rowTok} → ${colTok}: ${pct(val)}`}
                    style={{
                      aspectRatio: '1 / 1',
                      background: isMasked ? '#1b2329' : `rgba(76,219,229,${val})`,
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                      color: val > 0.5 ? '#001' : 'var(--text-dim)',
                      fontFamily: 'var(--mono)',
                    }}
                  >
                    {isMasked ? '' : Math.round(val * 100)}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
        칸의 숫자는 비율(%)이고, 각 줄의 합은 100%입니다(반올림 때문에 조금 어긋날 수 있음). 층과 헤드 번호는 0부터 셉니다.
        「낚₁ 낚₂」처럼 번호가 붙은 칸은 한 글자가 바이트 조각 두 토큰으로 갈린 것입니다. 이 모델은 Q 헤드 {ATTENTION_SAMPLE_MODEL.heads}개가 K/V {ATTENTION_SAMPLE_MODEL.kvHeads}벌을 나눠 쓰는 GQA 모델입니다(아래에서 다룹니다).
      </div>
    </div>
  )
}
