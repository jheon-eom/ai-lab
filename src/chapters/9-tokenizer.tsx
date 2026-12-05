import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { REAL_TOKEN_SAMPLES, REAL_TOKENIZERS, type TokenizerKey } from './tokenizer-samples'

export function TokenizerChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="09 · LLM 파이프라인 ①"
        title="토크나이저: 문자열을 정수로"
        lead="LLM은 문자를 모릅니다. 오직 정수 번호(토큰 id)만 이해해요. 토크나이저는 문자열을 '자주 같이 나오는 조각' 단위로 쪼개서 각 조각을 정수로 매핑합니다."
      />

      <LabShortcut anchor="tokenizer-bpe" label="직접 살펴보기" />

      <LearningObjectives items={[
        'LLM 입력이 문자열이 아닌 정수 id 열이고, 글자도 단어도 아닌 조각으로 자르는 이유를 설명한다.',
        'BPE의 핵심 아이디어(자주 붙는 두 조각을 하나로 병합)를 한 문장으로 말할 수 있다.',
        '"토큰 = 문자"가 아니라는 사실을 알고, 언어·기호에 따라 토큰 수가 달라지는 이유를 설명한다.',
        '특수 토큰(BOS/EOS)과 채팅 템플릿이 왜 필요한지 감각을 갖는다.',
      ]} />

      <ChapterTerms ids={['token', 'tokenizer', 'special-token', 'chat-template', 'context']} />

      <section id="tokenizer-pieces" className="section">
        <h2>글자도 단어도 아닌 '조각'으로 자르는 이유</h2>
        <p>
          모델은 글자를 그대로 계산할 수 없어서, 글을 잘라 조각마다 번호를 붙여 넣습니다. 이 조각이 <Term id="token">토큰</Term>이고,
          자르고 번호를 붙이는 규칙이 <Term id="tokenizer">토크나이저</Term>입니다. 그러면 어떤 크기로 잘라야 할까요?
        </p>
        <ul>
          <li>
            <b>글자 하나씩 자르면</b> 어떤 글이든 다룰 수 있지만 문장이 너무 길어집니다. <ChapterRef id="memory" />에서 본 것처럼
            모델은 토큰 하나를 만들 때마다 모델 전체를 한 번 읽으므로, 토큰이 많을수록 그만큼 느리고 비쌉니다.
          </li>
          <li>
            <b>단어 하나씩 자르면</b> 문장은 짧아지지만 단어 목록이 끝없이 늘어납니다. 한국어는 「먹었다 · 먹고 · 먹어서」처럼 끝이 계속 바뀌어 더 그렇습니다.
            목록에 없는 단어(신조어, 오타, 새 이름)는 아예 다룰 수 없습니다.
          </li>
        </ul>
        <p>
          그래서 그 사이를 씁니다. <b>자주 나오는 단어는 통째로 한 토큰, 드문 단어는 몇 조각으로</b> 나눕니다. 어떤 조각을 쓸지는 사람이 정하지 않고,
          아주 많은 글을 모은 <b>코퍼스</b>에서 자주 나온 순서로 고릅니다. 이렇게 모은 조각 목록이 <b>어휘(vocab)</b>이고, 목록 속 순번이 곧 토큰 id입니다.
        </p>
      </section>

      <section id="tokenizer-bpe" className="section">
        <h2>BPE 감 잡기: 자주 붙는 두 조각을 합친다</h2>
        <p>
          BPE(Byte-Pair Encoding)는 그 조각을 찾는 가장 흔한 방법입니다. 글자(정확히는 글자를 저장하는 바이트, 한글은 한 글자에 3바이트) 단위에서 시작해,
          코퍼스에서 <b>가장 자주 붙어 다니는 두 조각</b>을 하나로 합치는 일을 반복합니다. 합친 조각은 어휘에 새로 오르고, 합친 순서가 <b>병합 규칙</b>이 됩니다.
          어휘 크기는 모델마다 다릅니다. GPT-4o(o200k)는 <b>약 20만</b>, GPT-4(cl100k)는 <b>약 10만</b>, Llama 3는 <b>약 12만 8천</b>,
          예전 GPT-2·GPT-3는 <b>약 5만</b> 개입니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> "lower lowest slowest slower"에서 가장 자주 붙어 다니는 두 글자는 무엇일까요?
          그리고 두 번 합친 뒤에는 어떤 조각이 한 토큰이 될까요? 단계 1, 2를 눌러 확인하세요.
        </div>
        <BpeDemo />
        <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
          <p style={{ margin: '8px 0 0' }}>
            l+o가 4회로 가장 많습니다(o+w, w+e도 4회로 동률). 이어서 lo+w가 합쳐져, 네 단어에 모두 들어 있는 <span className="mono">low</span>가 두 번 만에 한 토큰이 됩니다.
            단계 3에서도 4회짜리 low+e가 먼저 합쳐지고, 2회씩만 나오는 쌍들은 그 뒤 차례입니다.
          </p>
        </details>
      </section>

      <section id="tokenizer-apply" className="section">
        <h2>규칙은 한 번 배우고 계속 쓴다</h2>
        <p>
          앞의 실습은 코퍼스에서 병합 규칙을 <b>배우는</b> 과정이었습니다. 배우기가 끝나면 규칙과 그 순서(합치기 순서표)는 <b>고정</b>됩니다.
          새 글이 들어오면 순서표의 규칙을 위에서부터 차례로 적용해 자르기만 하고, 새로 배우지는 않습니다. 학습 글과 합치기 횟수를 바꿔 가며 새 문장이 어떻게 잘리는지 보세요.
        </p>
        <BpeLearnVsApply />
      </section>

      <section id="tokenizer-sim" className="section">
        <h2>실제 토크나이저는 어떻게 자를까</h2>
        <p>
          아래는 문장 네 개를 실제 토크나이저 세 개로 잘라 본 결과입니다. OpenAI가 공개한 tiktoken 라이브러리로 미리 쟀습니다.
          문장과 토크나이저를 바꿔 가며 조각을 보세요.
        </p>
        <RealTokenizerDemo />
        <ul className="dim" style={{ marginTop: 14, lineHeight: 1.8 }}>
          <li>
            <b>같은 한국어 문장이 46 → 24 → 13토큰으로 줄었습니다.</b> 어휘가 크고 여러 언어의 글로 배운 토크나이저일수록 「어떻게」·「니까」 같은 한국어 조각이
            어휘에 올라 있기 때문입니다. 같은 뜻의 영어 문장은 셋 다 10토큰입니다.
          </li>
          <li>
            <b><span className="mono">‹EC›</span>처럼 보이는 조각은 바이트입니다.</b> 한글 한 글자는 3바이트라, 어휘에 없는 글자는 바이트 조각 2~3개로 쪼개집니다.
            GPT-2에서는 거의 모든 한글이 이렇게 잘립니다.
          </li>
          <li>
            <b>공백은 따로 떼지 않고 다음 단어 앞에 붙습니다</b>(<span className="mono">␣어떻게</span>, <span className="mono">␣return</span>).
            코드의 들여쓰기 공백을 GPT-2는 한 칸씩 세고, 뒤의 두 토크나이저는 묶어서 셉니다.
          </li>
        </ul>
        <p className="dim" style={{ fontSize: 13 }}>
          내 문장의 토큰 수는 쓰는 모델의 토크나이저로 직접 재야 합니다. OpenAI 모델은 tiktoken, 공개 모델은 Hugging Face transformers의{' '}
          <span className="mono">AutoTokenizer</span>로 잴 수 있습니다.
        </p>
      </section>

      <section id="tokenizer-special" className="section">
        <h2>인코딩·디코딩과 대화를 감싸는 특수 토큰</h2>
        <p>
          실제 서비스에서 토크나이저는 <b>양쪽으로</b> 씁니다. 사용자 문장을 토큰 id 열로 바꾸고(인코딩, encode), 모델이 내놓은 토큰 id를 다시 글로 바꿉니다(디코딩, decode).
          그리고 대화형 모델은 역할(system/user/assistant)을 구분하려고 <Term id="special-token">특수 토큰</Term>을 문장 사이에 끼워 넣습니다.
        </p>
        <SpecialTokensDemo />
        <div className="callout">
          <b><Term id="chat-template">채팅 템플릿</Term>(chat template)</b>은 <b>토크나이저 설정에 들어 있는 문자열 틀</b>입니다 (예: Llama 3의 <span className="mono">&lt;|start_header_id|&gt;user&lt;|end_header_id|&gt;</span>).
          같은 모델 가중치라도 템플릿을 잘못 쓰면 응답 품질이 크게 떨어집니다. transformers에서는
          <span className="mono"> apply_chat_template()</span>이 이 틀을 붙여 주고, vLLM 같은 서빙 엔진은 채팅 API 요청을 받을 때 내부에서 같은 템플릿을 적용합니다.
        </div>
        <p>
          <b>시작 토큰(BOS)</b>이 필요한 모델은 인코딩할 때 <b>맨 앞에만</b> 자동으로 붙습니다 (예: Llama 3의 <span className="mono">&lt;|begin_of_text|&gt;</span>).
          <b> 끝 토큰(EOS)</b>은 프롬프트 뒤에 붙이는 것이 아니라 <b>모델이 생성을 끝낼 때 내놓는 종료 신호</b>입니다 (Llama 3 채팅에서는 턴 끝 <span className="mono">&lt;|eot_id|&gt;</span>에서 생성을 멈춥니다).
        </p>
      </section>

      <section id="tokenizer-why" className="section">
        <h2>토큰 수가 곧 속도·비용·길이 한도</h2>
        <p>
          <ChapterRef id="memory" />에서 「단어 하나를 만들 때마다 모델 전체를 한 번 읽는다」고 했습니다. 그 단어가 정확히는 <b>토큰</b>입니다.
          그래서 같은 내용이라도 토큰이 많으면 그만큼 느리고 비쌉니다. 앞의 한국어 문장을 답으로 쓴다면 GPT-2 토크나이저로는 46토큰, GPT-4o 토크나이저로는 13토큰이라,
          모델은 같고 토크나이저만 다르다고 치면 <b>생성 시간이 약 3.5배</b> 차이 납니다(토큰당 4.8 ms인 04장의 예로 약 0.22초와 0.06초). API 요금도 토큰 수로 매깁니다.
        </p>
        <div className="card">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li><b>언어마다 토큰 수가 다릅니다.</b> 병합 규칙은 코퍼스에서 <b>자주 나온 조각 순</b>으로 만들어집니다. 코퍼스에 많이 나온 언어는 긴 조각이 통째로 어휘에 오르고,
              적게 나온 언어·기호는 짧은 조각이나 바이트로 남습니다. 배수는 <b>토크나이저마다 크게 다르니</b>(앞의 예에서 46 → 13) 단정하지 말고 실제 모델의 토크나이저로 재 보세요.</li>
            <li><b>길이 한도도 토큰으로 셉니다.</b> 모델이 한 번에 읽을 수 있는 길이(<Term id="context">컨텍스트</Term> 윈도우)는 모델에 따라 수천에서 수십만 토큰 이상입니다.
              글자 수로 바꾼 값은 언어·토크나이저에 따라 달라집니다.</li>
            <li><b>겉보기에 같은 문장도 다른 토큰이 될 수 있습니다.</b> 공백·대소문자, 유니코드 정규화(같은 한글을 완성형으로 적느냐 자모를 나눠 적느냐) 차이로 토큰 id가 바뀝니다.</li>
          </ul>
        </div>
        <p>
          이렇게 얻은 번호는 아직 뜻이 없는 순번일 뿐입니다. 다음 장(<ChapterRef id="embedding" />)에서 이 번호가 숫자 묶음(벡터)으로 바뀌면서 모델의 계산이 시작됩니다.
        </p>
      </section>

      <Quiz
        chapterId="tokenizer"
        questions={[
          {
            q: 'LLM이 문자열을 직접 다룰 수 있는가?',
            options: [
              '그렇다. 모델의 첫 층이 글자(유니코드 문자)를 하나씩 직접 읽는다',
              '아니다. 토크나이저가 문자열을 정수 id 시퀀스로 바꿔서 넣는다',
              '영어는 단어째로 직접 읽고, 그 밖의 언어만 정수로 바꿔 넣는다',
              '아니다. 문자열을 띄어쓰기 단위 단어로 잘라 단어 그대로 넣는다',
            ],
            answer: 1,
            explain: '모델의 입력은 항상 정수(토큰 id) 열입니다. 토크나이저는 그 정수를 만드는 규칙(어휘)입니다.',
            review: { label: '조각으로 자르는 이유', href: 'tokenizer-pieces' },
          },
          {
            q: 'BPE의 핵심 아이디어는?',
            options: [
              '문장을 고정된 글자 수(예: 4글자)마다 기계적으로 잘라 어휘를 만든다',
              '코퍼스에서 자주 붙어 나오는 두 조각을 하나로 병합하기를 반복해 어휘를 만든다',
              '띄어쓰기로 나눈 단어 가운데 자주 나온 것만 골라 통째로 어휘에 넣는다',
              '사전에 실린 형태소 목록을 기준으로 문장을 문법 단위로 나눠 어휘를 만든다',
            ],
            answer: 1,
            explain: 'BPE는 "자주 붙는 두 조각을 하나의 토큰으로 합치기"를 반복합니다. 자주 나오는 조각일수록 일찍 어휘에 오릅니다.',
            review: { label: 'BPE 감 잡기', href: 'tokenizer-bpe' },
          },
          {
            q: '"챗봇에 같은 모델 가중치를 쓰는데 응답 품질이 크게 낮다"는 상황에서, 토크나이저 쪽에서 흔한 원인은?',
            options: [
              '토크나이저가 토큰 id를 임베딩 벡터로 바꿔 주지 않아서',
              '역할을 구분하는 특수 토큰 배치(채팅 템플릿)가 학습 때와 달라서',
              '입력이 길어지면서 토크나이저의 병합 규칙이 새로 학습돼서',
              '같은 문장인데도 토크나이저가 매번 다른 id를 무작위로 내서',
            ],
            answer: 1,
            explain: '역할 구분 특수 토큰을 붙이지 않거나 다른 형식으로 붙이면 모델이 대화 흐름을 잘못 해석합니다. apply_chat_template()이 이 문제를 다룹니다.',
            review: { label: '특수 토큰과 채팅 템플릿', href: 'tokenizer-special' },
          },
          {
            q: '글자 수가 같은 한국어 문장과 영어 문장의 토큰 수에 대해 알맞은 것은?',
            options: [
              '글자 수가 같으면 토큰 수도 같다. 토큰은 글자를 세는 단위이기 때문이다',
              '한국어가 항상 정확히 3배 많다. 한글 한 글자가 UTF-8로 3바이트이기 때문이다',
              '병합 규칙에 따라 달라진다. 언어와 토크나이저마다 다르므로 직접 재 봐야 한다',
              '띄어쓰기 개수로 정해진다. 토큰은 띄어쓰기로 나눈 단어 하나이기 때문이다',
            ],
            answer: 2,
            explain: '토큰은 글자도 단어도 아니고 "자주 붙어 나온 조각"입니다. 학습 코퍼스에 많이 나온 조각일수록 길게 합쳐지므로, 같은 글자 수라도 언어·토크나이저에 따라 토큰 수가 달라집니다.',
            review: { label: '실제 토크나이저 비교', href: 'tokenizer-sim' },
          },
        ]}
      />
    </>
  )
}

const BPE_DEMO_TEXT = 'lower lowest slowest slower'

function BpeDemo() {
  const [step, setStep] = useState(0)

  // 병합 순서를 손으로 정하지 않고, bpeStages로 매 단계 가장 빈번한 쌍을 실제로 세어 고른다.
  const stages = useMemo(() => bpeStages(BPE_DEMO_TEXT, 5), [])
  const last = stages.length - 1
  const cur = stages[step]
  const next = step < last ? cur.pairs[0] : undefined
  const merged = step > 0 ? stages[step - 1].pairs[0] : undefined
  const highlighted = next ? pairPositions(cur.tokens, next[0], next[1]) : new Set<number>()
  const topPairs = cur.pairs.slice(0, 5)
  const maxCount = Math.max(1, ...topPairs.map((p) => p[2]))

  return (
    <div className="card padded">
      <div className="hstack">
        <span className="dim">단계</span>
        {stages.map((_, i) => (
          <button key={i} className={step === i ? 'primary' : ''} aria-pressed={step === i} onClick={() => setStep(i)}>
            {i}
          </button>
        ))}
        <span className="chip">{merged ? `합치기: ${merged[0]}+${merged[1]} (${merged[2]}회)` : '글자 단위'}</span>
      </div>
      <div className="mono" style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {cur.tokens.map((tok, i) => {
          const hot = highlighted.has(i)
          return (
            <span
              key={i}
              style={{
                padding: '4px 8px',
                background: hot ? '#002528' : tok === '␣' ? 'transparent' : '#070f14',
                border: hot ? '1px solid var(--accent)' : tok === '␣' ? '1px dashed #2b3a45' : '1px solid var(--border)',
                borderRadius: 6,
                color: hot ? 'var(--accent)' : tok === '␣' ? 'var(--text-mute)' : 'var(--text)',
                fontSize: 13,
              }}
            >
              {tok}
            </span>
          )
        })}
      </div>
      <div className="dim" style={{ marginTop: 12, fontSize: 12 }}>
        토큰 수: <b className="accent">{cur.tokens.length}</b>
        <span className="mute"> · 위의 괄호는 그 단계에서 합친 쌍이 나온 횟수입니다. 매번 가장 많이 나온 쌍을 고르고, 동률이면 먼저 나온 쌍을 고릅니다(동률 처리는 구현마다 다릅니다).</span>
      </div>

      {next ? (
        <>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 16, marginBottom: 6 }}>지금 붙어 있는 쌍과 나온 횟수 (많은 순 5개, 띄어쓰기를 넘는 쌍은 세지 않음)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {topPairs.map(([a, b, n], idx) => {
              const isTop = idx === 0
              return (
                <div key={`${a}|${b}`} style={{ display: 'grid', gridTemplateColumns: '96px 1fr 32px', gap: 10, alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: 13, color: isTop ? 'var(--accent)' : 'var(--text)', overflowWrap: 'anywhere' }}>
                    {a}+{b}
                  </span>
                  <div style={{ height: 14, background: '#13202a', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${(n / maxCount) * 100}%`,
                        height: '100%',
                        background: isTop ? 'var(--accent)' : '#b8b2fc77',
                        transition: 'width 200ms ease',
                      }}
                    />
                  </div>
                  <span className="mono dim" style={{ fontSize: 12, textAlign: 'right' }}>{n}</span>
                </div>
              )
            })}
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
            다음 단계에서 <b className="accent">'{next[0] + next[1]}'</b>을 한 토큰으로 합쳐 어휘에 올립니다.
          </div>
        </>
      ) : (
        <div className="callout" style={{ marginTop: 14 }}>
          이 실습은 다섯 번에서 멈췄지만, 실제로는 이 과정을 <b>수만~수십만 번</b> 반복합니다. 끝나면 자주 나오는 어근·어미·단어가 한 토큰으로 자리 잡습니다.
          실제 BPE에는 띄어쓰기·숫자를 미리 나눠 두는 규칙(pre-tokenization)과 어휘에 없는 글자를 바이트 조각으로 나타내는 규칙 같은 세부 규칙이 더 붙습니다.
        </div>
      )}
    </div>
  )
}

function mergePair(arr: string[], a: string, b: string): string[] {
  const out: string[] = []
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === a && arr[i + 1] === b) {
      out.push(a + b)
      i++
    } else out.push(arr[i])
  }
  return out
}

// mergePair가 합칠 자리(겹치지 않게 왼쪽부터)를 그대로 표시한다.
function pairPositions(arr: string[], a: string, b: string): Set<number> {
  const hit = new Set<number>()
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] === a && arr[i + 1] === b) {
      hit.add(i)
      hit.add(i + 1)
      i++
    }
  }
  return hit
}

// 공백은 ␣로 바꿔 보이게 한다. 글자는 코드 포인트 단위로 떼어 이모지가 반으로 쪼개지지 않게 한다.
function toSymbols(text: string): string[] {
  return Array.from(text, (c) => (c === ' ' ? '␣' : c))
}

// 실제 토크나이저 조각의 공백·줄바꿈을 눈에 보이게 바꾼다.
function showPiece(piece: string): string {
  return piece.replace(/ /g, '␣').replace(/\n/g, '↵')
}

function RealTokenizerDemo() {
  const [sampleIdx, setSampleIdx] = useState(0)
  const [tk, setTk] = useState<TokenizerKey>('o200k')
  const sample = REAL_TOKEN_SAMPLES[sampleIdx]
  const tokens = sample.tokens[tk]
  const tokenizer = REAL_TOKENIZERS.find((t) => t.key === tk)
  const colors = ['#43d3e233', '#b8b2fc33', '#f2af5533', '#ff9fa933', '#51cff333']

  return (
    <div className="card padded">
      <div className="hstack" role="group" aria-label="문장 고르기">
        <span className="dim">문장</span>
        {REAL_TOKEN_SAMPLES.map((s, i) => (
          <button key={s.label} className={i === sampleIdx ? 'primary' : ''} aria-pressed={i === sampleIdx} onClick={() => setSampleIdx(i)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="hstack" role="group" aria-label="토크나이저 고르기" style={{ marginTop: 8 }}>
        <span className="dim">토크나이저</span>
        {REAL_TOKENIZERS.map((t) => (
          <button key={t.key} className={t.key === tk ? 'primary' : ''} aria-pressed={t.key === tk} onClick={() => setTk(t.key)}>
            {t.name} · {sample.tokens[t.key].length}토큰
          </button>
        ))}
      </div>
      <div className="mute" style={{ fontSize: 12, marginTop: 6 }}>{tokenizer?.note}</div>

      <pre style={{ marginTop: 12, whiteSpace: 'pre-wrap', fontSize: 13 }}>{sample.text}</pre>
      <div className="hstack" style={{ marginTop: 8 }}>
        <span className="chip">글자 {Array.from(sample.text).length}</span>
        <span className="chip">바이트 {new TextEncoder().encode(sample.text).length}</span>
        <span className="chip accent">토큰 {tokens.length}</span>
      </div>

      <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {tokens.map(([piece, id], i) => {
          const partial = piece.includes('‹')
          return (
            <span
              key={i}
              className="mono"
              title={`id ${id}`}
              style={{
                background: partial ? 'transparent' : colors[i % colors.length],
                border: partial ? '1px dashed var(--text-mute)' : '1px solid var(--border)',
                color: partial ? 'var(--text-mute)' : 'var(--text)',
                padding: '4px 8px',
                borderRadius: 6,
                fontSize: 13,
                whiteSpace: 'pre',
              }}
            >
              {showPiece(piece)}
            </span>
          )
        })}
      </div>
      <div className="mono dim" style={{ marginTop: 12, fontSize: 12, overflowWrap: 'anywhere' }}>
        id: [{tokens.map(([, id]) => id).join(', ')}]
      </div>
      <div className="mute" style={{ fontSize: 12, marginTop: 8 }}>
        <span className="mono">␣</span> 공백 · <span className="mono">↵</span> 줄바꿈 · 점선 칸 <span className="mono">‹EC›</span>는 글자 하나를 다 담지 못한 바이트 조각(16진수)입니다.
      </div>
    </div>
  )
}

// —— BPE 배우기(순서표 만들기) vs 적용(순서표대로 자르기) ——
type Merge = [string, string, number] // [앞 조각, 뒤 조각, 그때의 빈도]

// 지금 붙어 있는 쌍을 세어 많은 순으로 돌려준다. 띄어쓰기를 넘는 쌍은 세지 않는다.
// 동률이면 먼저 나온 쌍이 앞에 온다(sort는 안정 정렬, 실제 구현마다 동률 처리는 다르다).
function countPairs(toks: string[]): Merge[] {
  const counts = new Map<string, Merge>()
  for (let i = 0; i < toks.length - 1; i++) {
    if (toks[i] === '␣' || toks[i + 1] === '␣') continue
    const key = JSON.stringify([toks[i], toks[i + 1]])
    const hit = counts.get(key)
    if (hit) hit[2]++
    else counts.set(key, [toks[i], toks[i + 1], 1])
  }
  return Array.from(counts.values()).sort((x, y) => y[2] - x[2])
}

// 단계마다 그때의 토큰 열과 쌍 빈도를 남긴다. 다음 단계는 빈도 1위 쌍을 합친 결과다.
function bpeStages(corpus: string, numMerges: number) {
  let toks = toSymbols(corpus)
  const stages: { tokens: string[]; pairs: Merge[] }[] = []
  for (let k = 0; k <= numMerges; k++) {
    const pairs = countPairs(toks)
    stages.push({ tokens: toks, pairs })
    if (k === numMerges || pairs.length === 0) break
    toks = mergePair(toks, pairs[0][0], pairs[0][1])
  }
  return stages
}
function bpeLearn(corpus: string, numMerges: number): Merge[] {
  return bpeStages(corpus, numMerges).slice(0, -1).map((s) => s.pairs[0])
}
function bpeApply(text: string, merges: Merge[]) {
  let toks = toSymbols(text)
  for (const [a, b] of merges) toks = mergePair(toks, a, b)
  return toks
}

function BpeLearnVsApply() {
  const [corpus, setCorpus] = useState('the cat sat the mat the bat the cat')
  const [numMerges, setNumMerges] = useState(4)
  const [inputText, setInputText] = useState('the fat cat')

  const merges = useMemo(() => bpeLearn(corpus, numMerges), [corpus, numMerges])
  const encoded = useMemo(() => bpeApply(inputText, merges), [inputText, merges])

  return (
    <div className="card padded">
      <div className="grid-2" style={{ gap: 20 }}>
        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>학습 글(코퍼스)</div>
          <textarea aria-label="BPE 학습 글"
            rows={2}
            value={corpus}
            onChange={(e) => setCorpus(e.target.value)}
            style={{ width: '100%', resize: 'vertical' }}
          />
          <div className="hstack" style={{ marginTop: 8 }}>
            <span className="dim">합치기 횟수</span>
            <input aria-label="합치기 횟수" type="range" min={0} max={10} value={numMerges} onChange={(e) => setNumMerges(Number(e.target.value))} style={{ width: 140 }} />
            <span className="chip accent mono">{numMerges}</span>
          </div>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>배운 합치기 순서표 (위가 먼저)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {merges.map(([a, b, n], i) => (
              <div key={i} className="mono" style={{ fontSize: 12 }}>
                <span className="mute">{i + 1}.</span>{' '}
                <span style={{ color: '#43d3e2' }}>{a}</span>
                <span className="mute"> + </span>
                <span style={{ color: '#b8b2fc' }}>{b}</span>
                <span className="mute"> → </span>
                <span className="accent">{a + b}</span>
                <span className="mute"> · {n}회</span>
              </div>
            ))}
            {merges.length === 0 && <span className="dim mono" style={{ fontSize: 12 }}>(아직 없음)</span>}
          </div>
        </div>

        <div>
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>새 문장</div>
          <input aria-label="배운 순서표로 자를 새 문장" type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} style={{ width: '100%' }} />
          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>
            순서표를 <b>위에서부터 차례로 적용</b>한 결과 · 새로 배우지 않음
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            {encoded.map((t, i) => (
              <span
                key={i}
                className="mono"
                style={{
                  padding: '3px 7px',
                  fontSize: 12,
                  background: t === '␣' ? 'transparent' : '#070f14',
                  border: t === '␣' ? '1px dashed #2b3a45' : '1px solid var(--border)',
                  borderRadius: 4,
                  color: t === '␣' ? 'var(--text-mute)' : 'var(--text)',
                }}
              >
                {t}
              </span>
            ))}
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 10 }}>
            같은 순서표로 다른 문장을 자를 때 <b>규칙은 새로 생기지 않습니다</b>. 학습 글에 없던 드문 조합은 짧은 조각이나 글자 하나로 남습니다
            (기본값에서는 fat이 f + at으로 잘립니다).
          </div>
        </div>
      </div>
    </div>
  )
}

// —— 특수 토큰 · 채팅 템플릿 ——
type Msg = { role: 'system' | 'user' | 'assistant'; content: string }
function llama3Template(msgs: Msg[]): string {
  const parts = ['<|begin_of_text|>']
  for (const m of msgs) {
    parts.push(
      `<|start_header_id|>${m.role}<|end_header_id|>\n\n${m.content}<|eot_id|>`,
    )
  }
  parts.push('<|start_header_id|>assistant<|end_header_id|>\n\n')
  return parts.join('')
}
function chatMLTemplate(msgs: Msg[]): string {
  const parts: string[] = []
  for (const m of msgs) {
    parts.push(`<|im_start|>${m.role}\n${m.content}<|im_end|>`)
  }
  parts.push('<|im_start|>assistant\n')
  return parts.join('\n')
}
function highlightSpecial(s: string) {
  const re = /(<\|[^|]+\|>)/g
  return s.split(re).map((part, i) => {
    if (/^<\|.+\|>$/.test(part)) {
      return (
        <span key={i} className="mono" style={{ background: '#002528', color: '#43d3e2', padding: '1px 4px', borderRadius: 3 }}>
          {part}
        </span>
      )
    }
    return <span key={i}>{part}</span>
  })
}

function SpecialTokensDemo() {
  const [tmpl, setTmpl] = useState<'llama3' | 'chatml'>('llama3')
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: 'system', content: '너는 친절한 한국어 조교야.' },
    { role: 'user', content: '트랜스포머 한 문장으로 설명해줘.' },
  ])

  const output = tmpl === 'llama3' ? llama3Template(msgs) : chatMLTemplate(msgs)

  const updateMsg = (i: number, key: 'role' | 'content', v: string) => {
    const next = msgs.map((m) => ({ ...m }))
    if (key === 'role') next[i].role = v as Msg['role']
    else next[i].content = v
    setMsgs(next)
  }

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>채팅 템플릿 · 인코딩 전에 문자열 조립</div>
          <div className="dim" style={{ fontSize: 13 }}>
            역할별 특수 토큰이 문장 사이에 끼어 들어갑니다. 이 결과 문자열을 tokenizer.encode()에 넣으면 정수 id 열이 나옵니다.
            템플릿이 시작 토큰까지 이미 넣는 경우(Llama 3)에는 인코딩할 때 특수 토큰 자동 추가를 꺼야(transformers 기준 <span className="mono">add_special_tokens=False</span>) BOS가 두 번 들어가지 않습니다.
          </div>
        </div>
        <div className="hstack">
          <button className={tmpl === 'llama3' ? 'primary' : ''} onClick={() => setTmpl('llama3')}>Llama 3</button>
          <button className={tmpl === 'chatml' ? 'primary' : ''} onClick={() => setTmpl('chatml')}>ChatML</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {msgs.map((m, i) => (
          <div key={i} className="hstack" style={{ alignItems: 'flex-start' }}>
            <select aria-label={`메시지 ${i + 1} 역할`} value={m.role} onChange={(e) => updateMsg(i, 'role', e.target.value)} style={{ width: 120 }}>
              <option value="system">system</option>
              <option value="user">user</option>
              <option value="assistant">assistant</option>
            </select>
            <input aria-label={`메시지 ${i + 1} 내용`} type="text" value={m.content} onChange={(e) => updateMsg(i, 'content', e.target.value)} style={{ flex: 1 }} />
            <button onClick={() => setMsgs(msgs.filter((_, k) => k !== i))} title="삭제" aria-label={`메시지 ${i + 1} 삭제`}>×</button>
          </div>
        ))}
        <button onClick={() => setMsgs([...msgs, { role: 'user', content: '' }])} style={{ alignSelf: 'flex-start' }}>+ 메시지</button>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>
        템플릿 적용 결과 (특수 토큰 강조)
      </div>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{highlightSpecial(output)}</pre>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>
        Llama 3 계열의 대표 특수 토큰 (참고 · Meta 공식 tokenizer.json)
      </div>
      <div className="special-tokens">
        {[
          ['<|begin_of_text|>', '글 전체 시작 (BOS)'],
          ['<|end_of_text|>', '텍스트 끝 (EOS)'],
          ['<|start_header_id|>', '역할 헤더 시작'],
          ['<|end_header_id|>', '역할 헤더 끝'],
          ['<|eot_id|>', '한 턴 끝 · 채팅에서 생성을 멈추는 신호'],
          ['<|python_tag|>', '도구 호출 시작 (Llama 3.1부터)'],
        ].map(([tok, note]) => (
          <span key={tok} className="chip special-token-chip">
            <span className="mono special-token-name">{tok}</span>
            <span className="mute special-token-note"> · {note}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
