import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'

export function TokenizerChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="09 · LLM 파이프라인 ①"
        title="토크나이저: 문자열을 정수로"
        lead="LLM은 문자를 모릅니다. 오직 정수(token id)만 이해해요. 토크나이저는 문자열을 '자주 같이 나오는 조각' 단위로 쪼개서 각 조각을 정수로 매핑합니다."
      />

      <LabShortcut anchor="tokenizer-bpe" label="직접 살펴보기" />

      <LearningObjectives items={[
        'LLM 입력이 문자열이 아닌 정수 id 시퀀스임을 이해한다.',
        'BPE의 핵심 아이디어(자주 붙는 두 조각을 하나로 병합)를 한 문장으로 말할 수 있다.',
        '"토큰 = 문자"가 아니라는 사실을 알고, 언어·기호에 따라 토큰 수가 달라지는 이유를 설명한다.',
        'BOS/EOS 같은 특수 토큰과 chat template이 왜 필요한지 감각을 갖는다.',
      ]} />

      <ChapterTerms ids={['token', 'tokenizer', 'chat-template', 'context']} />

      <section id="tokenizer-bpe" className="section">
        <h2>Byte-Pair Encoding(BPE) 감 잡기</h2>
        <p>
          시작은 문자(정확히는 바이트) 단위입니다. 코퍼스에서 <b>가장 자주 붙어 다니는 두 조각</b>을 하나로 합치는 과정을 반복합니다.
          이 <b>병합 규칙</b>이 어휘(vocab)를 만들어요. vocab 크기는 모델마다 다릅니다 — GPT-4o(o200k)는 <b>약 20만</b>,
          GPT-4(cl100k)는 <b>약 10만</b>, Llama 3는 <b>128K</b>, 예전 GPT-2/3는 <b>~5만</b> 수준이었습니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> "lower lowest slowest slower"에서 가장 자주 붙어 다니는 두 글자는 무엇일까요?
          그리고 두 번 병합한 뒤에는 어떤 조각이 한 토큰이 될까요? step 1, 2에서 확인하세요.
        </div>
        <BpeDemo />
        <p className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <b>예측의 답.</b> l+o가 4회로 가장 많습니다(o+w, w+e도 4회로 동률). 이어서 lo+w가 합쳐져, 네 단어에 모두 들어 있는 <span className="mono">low</span>가 두 번 만에 한 토큰이 됩니다.
          step 3에서도 4회짜리 low+e가 먼저 합쳐지고, 2회씩만 나오는 쌍들은 그 뒤 차례예요.
        </p>
        <BpePairFrequency />
      </section>

      <section id="tokenizer-sim" className="section">
        <h2>토큰화 시뮬레이션</h2>
        <div className="callout warn">
          <b>주의</b>: 아래 데모의 <span className="mono">pseudoTokenize</span>는 실제 BPE 토크나이저가 아니라
          <b> 데모용 휴리스틱</b>입니다. 결과 토큰 수·경계·id는 tiktoken/SentencePiece 같은 실제 토크나이저와 다릅니다.
          토큰 개수는 <b>정확한 값이 아니라 감각용 근사</b>로 봐주세요.
        </div>
        <TokenizeDemo />
      </section>

      <section className="section">
        <h2>학습 vs 적용 — merge rank는 한 번 얻고 계속 씀</h2>
        <p>
          앞의 데모는 "코퍼스에서 병합 규칙을 <b>학습</b>하는 과정"을 보여줬습니다. 실제 배포 후에는 이 <b>merge rank(순서표)</b>가 <b>고정</b>됩니다.
          새 입력이 들어오면 학습된 규칙을 우선순위대로 적용해 <b>인코딩</b>만 합니다. 학습은 없어요.
        </p>
        <BpeLearnVsApply />
      </section>

      <section id="tokenizer-special" className="section">
        <h2>encode / decode · 특수 토큰 · chat template</h2>
        <p>
          실제 서빙에서 토크나이저는 <b>양방향</b>으로 씁니다: 사용자 문자열 → 토큰 id 시퀀스 (encode) → 모델 forward → 토큰 id → 문자열 (decode).
          그리고 대화형 모델은 역할(user/assistant/system)을 구분하기 위해 <b>특수 토큰</b>을 문장 사이에 끼워 넣습니다.
        </p>
        <SpecialTokensDemo />
        <div className="callout">
          <b>Chat template</b>은 <b>토크나이저 설정에 포함된 문자열 템플릿</b>입니다 (예: Llama 3의 <span className="mono">&lt;|start_header_id|&gt;user&lt;|end_header_id|&gt;</span>).
          같은 모델 가중치라도 template를 잘못 쓰면 응답 품질이 크게 떨어집니다. transformers에서는
          <span className="mono"> apply_chat_template()</span>이 이걸 붙여 주고, vLLM 같은 서빙 엔진은 채팅 API 요청을 받을 때 내부에서 같은 템플릿을 적용합니다.
        </div>
      </section>

      <section id="tokenizer-why" className="section">
        <h2>왜 이게 중요한가</h2>
        <div className="card">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li>비용/속도는 문자 수가 아니라 <b>토큰 수</b>로 정해집니다(대체로 토큰 수에 비례).</li>
            <li>영어가 아닌 언어·이모지·소스 코드는 대체로 <b>문자당 토큰이 더 많이</b> 나옵니다.
              다만 배수는 <b>토크나이저마다 크게 다릅니다</b> — 예전 GPT-2/3에서는 한글이 문자당 2~3 토큰까지 갔지만,
              Llama 3(128K vocab)나 o200k처럼 다국어 코퍼스로 학습된 최신 토크나이저는 그 격차가 훨씬 줄었습니다.
              단정하지 말고 실제 모델의 tokenizer로 재보는 습관이 안전합니다.</li>
            <li><b>왜 언어마다 다를까요?</b> 병합 규칙은 학습 코퍼스에서 <b>자주 나온 조각 순</b>으로 만들어집니다. 코퍼스에 많이 나온 언어는 긴 조각이 통째로 어휘에 오르고,
              적게 나온 언어·기호는 병합이 덜 되어 짧은 조각이나 바이트로 남습니다. 한글 한 글자는 UTF-8로 3바이트라, 병합이 안 된 글자는 여러 토큰으로 쪼개질 수 있어요.</li>
            <li>모델의 <b>컨텍스트 길이</b>도 토큰 단위로 적습니다(모델에 따라 수천에서 수십만 토큰 이상). 문자 수 환산은 언어·토크나이저에 따라 달라집니다.</li>
            <li>같은 문장이라도 공백·대소문자·유니코드 정규화 차이로 다른 토큰 id가 됩니다.</li>
            <li><b>BOS</b>(시작 표시)가 필요한 모델은 encode 때 <b>맨 앞에만</b> 자동으로 붙습니다 (예: Llama 3의 <span className="mono">&lt;|begin_of_text|&gt;</span>).
              <b> EOS</b>는 프롬프트 뒤에 붙이는 것이 아니라 <b>모델이 생성을 끝낼 때 내놓는 종료 신호</b>예요 (Llama 3 채팅에서는 턴 끝 <span className="mono">&lt;|eot_id|&gt;</span>에서 생성을 멈춥니다).</li>
          </ul>
        </div>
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
            explain: '모델의 입력은 항상 정수(token id) 시퀀스입니다. 토크나이저는 그 정수를 만드는 규칙(어휘집)이에요.',
            review: { label: 'BPE 감 잡기', href: 'tokenizer-bpe' },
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
            explain: 'BPE는 "자주 붙는 pair를 하나의 토큰으로 승격"을 반복합니다. 자주 나오는 서브워드가 상위 어휘에 오르는 거예요.',
            review: { label: 'BPE 감 잡기', href: 'tokenizer-bpe' },
          },
          {
            q: '"챗봇에 같은 모델 가중치를 쓰는데 응답 품질이 크게 낮다"는 상황에서, 토크나이저 쪽에서 흔한 원인은?',
            options: [
              '토크나이저가 토큰 id를 임베딩 벡터로 바꿔 주지 않아서',
              '역할을 구분하는 특수 토큰 배치(chat template)가 학습 때와 달라서',
              '입력이 길어지면서 토크나이저의 병합 규칙이 새로 학습돼서',
              '같은 문장인데도 토크나이저가 매번 다른 id를 무작위로 내서',
            ],
            answer: 1,
            explain: '역할 구분 특수 토큰을 붙이지 않거나 다른 형식으로 붙이면 모델이 대화 흐름을 잘못 해석해요. apply_chat_template()이 이 문제를 다룹니다.',
            review: { label: 'chat template', href: 'tokenizer-special' },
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
            explain: '토큰은 글자도 단어도 아니고 "자주 붙어 나온 조각"입니다. 학습 코퍼스에 많이 나온 조각일수록 길게 합쳐지므로, 같은 글자 수라도 언어·토크나이저에 따라 토큰 수가 달라져요.',
            review: { label: '왜 이게 중요한가', href: 'tokenizer-why' },
          },
        ]}
      />
    </>
  )
}

const BPE_DEMO_TEXT = 'lower lowest slowest slower'

function BpeDemo() {
  const [step, setStep] = useState(0)

  // 병합 순서를 손으로 정하지 않고, 아래 bpeLearn으로 매 단계 가장 빈번한 쌍을 실제로 세어 고른다.
  const { stages, labels } = useMemo(() => {
    const merges = bpeLearn(BPE_DEMO_TEXT, 5)
    const all: string[][] = [BPE_DEMO_TEXT.split('').map((c) => (c === ' ' ? '␣' : c))]
    for (const [a, b] of merges) all.push(mergePair(all[all.length - 1], a, b))
    return { stages: all, labels: ['character', ...merges.map(([a, b, n]) => `merge: ${a}+${b} (${n}회)`)] }
  }, [])

  return (
    <div className="card padded">
      <div className="hstack">
        <span className="dim">step</span>
        {stages.map((_, i) => (
          <button key={i} className={step === i ? 'primary' : ''} onClick={() => setStep(i)}>
            {i}
          </button>
        ))}
        <span className="chip">{labels[step]}</span>
      </div>
      <div className="mono" style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {stages[step].map((tok, i) => (
          <span
            key={i}
            style={{
              padding: '4px 8px',
              background: tok === '␣' ? 'transparent' : '#070f14',
              border: tok === '␣' ? '1px dashed #2b3a45' : '1px solid var(--border)',
              borderRadius: 6,
              color: tok === '␣' ? 'var(--text-mute)' : 'var(--text)',
              fontSize: 13,
            }}
          >
            {tok}
          </span>
        ))}
      </div>
      <div className="dim" style={{ marginTop: 12, fontSize: 12 }}>
        토큰 수: <b className="accent">{stages[step].length}</b>
        <span className="mute"> · 괄호 안은 그 단계에서 합친 쌍이 나온 횟수입니다. 매번 가장 많이 나온 쌍을 고르고, 동률이면 먼저 나온 쌍을 고릅니다(동률 처리는 구현마다 다릅니다).</span>
      </div>
    </div>
  )
}

function BpePairFrequency() {
  const [step, setStep] = useState(0)

  // simulate corpus tokens through iterative merges
  const corpus = 'the cat sat the mat the bat the cat'

  const stages = useMemo(() => {
    const runs: { tokens: string[]; pairCounts: [string, number][]; chosen?: [string, string] }[] = []
    let toks = corpus.split('').map((c) => (c === ' ' ? '␣' : c))
    for (let k = 0; k < 4; k++) {
      // count pairs
      const counts = new Map<string, number>()
      for (let i = 0; i < toks.length - 1; i++) {
        if (toks[i] === '␣' || toks[i + 1] === '␣') continue
        const key = `${toks[i]}|${toks[i + 1]}`
        counts.set(key, (counts.get(key) ?? 0) + 1)
      }
      const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6)
      const topKey = sorted[0]?.[0]
      const chosen = topKey ? (topKey.split('|') as [string, string]) : undefined
      runs.push({
        tokens: toks.slice(),
        pairCounts: sorted.map(([k, v]) => [k.replace('|', ''), v]),
        chosen,
      })
      if (chosen) toks = mergePair(toks, chosen[0], chosen[1])
    }
    // final state
    runs.push({ tokens: toks, pairCounts: [] })
    return runs
  }, [])

  const cur = stages[step]
  const maxCount = Math.max(1, ...cur.pairCounts.map(([, c]) => c))

  return (
    <div className="card padded" style={{ marginTop: 16 }}>
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>BPE 알고리즘 — 가장 빈번한 쌍 선택</div>
          <div className="dim" style={{ fontSize: 13 }}>
            매 반복마다 <b>모든 인접 쌍의 빈도</b>를 세고, <b>가장 많이 나타난 쌍</b>을 하나의 토큰으로 합칩니다.
          </div>
        </div>
        <div className="hstack">
          {stages.map((_, i) => (
            <button key={i} className={step === i ? 'primary' : ''} onClick={() => setStep(i)}>
              iter {i}
            </button>
          ))}
        </div>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>corpus: "{corpus}"</div>
      <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>현재 토큰 시퀀스 ({cur.tokens.length}개)</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, padding: 10, background: '#070f14', border: '1px solid var(--border)', borderRadius: 8 }}>
        {cur.tokens.map((t, i) => {
          const isPairStart =
            cur.chosen && t === cur.chosen[0] && cur.tokens[i + 1] === cur.chosen[1]
          const isPairEnd =
            cur.chosen && i > 0 && t === cur.chosen[1] && cur.tokens[i - 1] === cur.chosen[0]
          const highlighted = isPairStart || isPairEnd
          return (
            <span
              key={i}
              className="mono"
              style={{
                padding: '3px 7px',
                fontSize: 12,
                background: highlighted ? '#002528' : t === '␣' ? 'transparent' : '#070f14',
                border: highlighted ? '1px solid var(--accent)' : t === '␣' ? '1px dashed #2b3a45' : '1px solid var(--border)',
                color: highlighted ? 'var(--accent)' : t === '␣' ? 'var(--text-mute)' : 'var(--text)',
                borderRadius: 4,
              }}
            >
              {t}
            </span>
          )
        })}
      </div>

      {cur.pairCounts.length > 0 && (
        <>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 16, marginBottom: 6 }}>인접 쌍 빈도</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {cur.pairCounts.map(([pair, cnt], idx) => {
              const isTop = idx === 0
              return (
                <div key={pair} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 40px', gap: 10, alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: 13, color: isTop ? 'var(--accent)' : 'var(--text)' }}>
                    {pair}
                  </span>
                  <div style={{ height: 14, background: '#13202a', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${(cnt / maxCount) * 100}%`,
                        height: '100%',
                        background: isTop ? 'var(--accent)' : '#b8b2fc77',
                        transition: 'width 200ms ease',
                      }}
                    />
                  </div>
                  <span className="mono dim" style={{ fontSize: 12, textAlign: 'right' }}>{cnt}</span>
                </div>
              )
            })}
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
            {cur.chosen ? (
              <>다음 스텝에서 <b className="accent">'{cur.chosen.join('')}'</b>가 새 토큰으로 vocab에 추가됩니다.</>
            ) : (
              <>더 이상 병합할 쌍이 없습니다.</>
            )}
          </div>
        </>
      )}

      {cur.pairCounts.length === 0 && (
        <div className="callout" style={{ marginTop: 14 }}>
          이 과정을 <b>수만~수십만 번</b> 반복해 학습이 끝나면, vocab에 자주 등장하는 어근·접미사·단어가 하나의 토큰으로 자리 잡습니다.
          실제 BPE는 여기에 pre-tokenization, byte-level fallback 같은 세부 규칙이 붙어요.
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

function TokenizeDemo() {
  const [text, setText] = useState('안녕하세요, LLM은 문자를 어떻게 봅니까?')

  const tokens = useMemo(() => pseudoTokenize(text), [text])

  const colors = ['#43d3e233', '#b8b2fc33', '#f2af5533', '#ff9fa933', '#51cff333']

  return (
    <div className="card padded">
      <textarea aria-label="토큰화할 문장"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        style={{ width: '100%', resize: 'vertical' }}
      />
      <div className="hstack" style={{ marginTop: 12 }}>
        <span className="chip">chars: {[...text].length}</span>
        <span className="chip accent">tokens: {tokens.length}</span>
        <span className="chip">bytes: {new TextEncoder().encode(text).length}</span>
      </div>

      <div className="mute mono" style={{ fontSize: 11, marginTop: 8 }}>
        heuristic · 실제 토크나이저 아님
      </div>
      <div className="dim" style={{ fontSize: 12, marginTop: 6 }}>
        이 휴리스틱은 영어 단어를 4글자씩 자르고, 한글·기호는 글자 하나를 1토큰으로 셉니다. 실제 토크나이저에서는 자주 쓰는 조각은 여러 글자가 1토큰이 되고,
        드문 글자는 바이트 단위로 쪼개질 수 있습니다 — 바이트 단위 BPE라면 위 <span className="mono">bytes</span> 값이 토큰 수의 상한입니다.
        공백도 실제로는 보통 따로 떼지 않고 다음 단어 앞에 붙여 한 토큰으로 만듭니다.
      </div>

      <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {tokens.map((t, i) => (
          <span
            key={i}
            className="mono"
            style={{
              background: colors[i % colors.length],
              border: '1px solid var(--border)',
              padding: '4px 8px',
              borderRadius: 6,
              fontSize: 13,
              whiteSpace: 'pre',
            }}
          >
            {t.text}
          </span>
        ))}
      </div>
      <div className="mono dim" style={{ marginTop: 12, fontSize: 12, overflowWrap: 'anywhere' }}>
        ids: [{tokens.map((t) => t.id).join(', ')}]
      </div>
    </div>
  )
}

function pseudoTokenize(s: string) {
  const out: { text: string; id: number }[] = []
  const re = /^([A-Za-z]+|\d+|\s+)/
  let rest = s
  while (rest.length > 0) {
    const m = re.exec(rest)
    if (m && /[A-Za-z]/.test(m[1])) {
      let chunk = m[1]
      // break long words
      while (chunk.length > 4) {
        out.push({ text: chunk.slice(0, 4), id: hash(chunk.slice(0, 4)) })
        chunk = chunk.slice(4)
      }
      if (chunk) out.push({ text: chunk, id: hash(chunk) })
      rest = rest.slice(m[1].length)
    } else if (m) {
      // 숫자 묶음 · 공백 묶음
      out.push({ text: m[1], id: hash(m[1]) })
      rest = rest.slice(m[1].length)
    } else {
      // 그 밖의 문자(한글·기호·이모지 등)는 글자 하나를 토큰 하나로 센다.
      // 코드 포인트 단위로 떼어 이모지 같은 문자가 반으로 쪼개지지 않게 한다.
      const ch = String.fromCodePoint(rest.codePointAt(0) ?? 0)
      out.push({ text: ch, id: hash(ch) })
      rest = rest.slice(ch.length)
    }
  }
  return out
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0x7fffffff
  return h % 100000
}

// —— BPE 학습(rank 뽑기) vs 인코딩(rank 적용) ——
// 매 단계 "가장 자주 나온 인접 쌍"을 세어 고른다. 동률이면 먼저 나온 쌍(실제 구현마다 동률 처리는 다르다).
type Merge = [string, string, number] // [앞 조각, 뒤 조각, 그때의 빈도]
function bpeLearn(corpus: string, numMerges: number) {
  let toks = corpus.split('').map((c) => (c === ' ' ? '␣' : c))
  const merges: Merge[] = []
  for (let k = 0; k < numMerges; k++) {
    const counts = new Map<string, number>()
    for (let i = 0; i < toks.length - 1; i++) {
      if (toks[i] === '␣' || toks[i + 1] === '␣') continue
      const key = JSON.stringify([toks[i], toks[i + 1]])
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]
    if (!top) break
    const [a, b] = JSON.parse(top[0]) as [string, string]
    merges.push([a, b, top[1]])
    toks = mergePair(toks, a, b)
  }
  return merges
}
function bpeApply(text: string, merges: Merge[]) {
  let toks = text.split('').map((c) => (c === ' ' ? '␣' : c))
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
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>학습 코퍼스</div>
          <textarea aria-label="BPE 학습 코퍼스"
            rows={2}
            value={corpus}
            onChange={(e) => setCorpus(e.target.value)}
            style={{ width: '100%', resize: 'vertical' }}
          />
          <div className="hstack" style={{ marginTop: 8 }}>
            <span className="dim">merges 수</span>
            <input aria-label="병합 횟수" type="range" min={0} max={10} value={numMerges} onChange={(e) => setNumMerges(Number(e.target.value))} style={{ width: 140 }} />
            <span className="chip accent mono">{numMerges}</span>
          </div>
          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>학습된 merge rank (우선순위)</div>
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
          <div className="mono dim" style={{ fontSize: 11, marginBottom: 6 }}>새 입력 문자열</div>
          <input aria-label="학습된 규칙을 적용할 새 문자열" type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} style={{ width: '100%' }} />
          <div className="mono dim" style={{ fontSize: 11, marginTop: 10, marginBottom: 6 }}>
            학습된 규칙을 <b>순서대로 적용</b>한 결과 · 학습은 안 일어남 (rank는 고정)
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
            같은 rank로 다른 입력을 인코딩할 때 <b>규칙이 새로 만들어지지 않음</b>에 유의. 학습 코퍼스에 없던 rare 조합은
            더 짧은 조각이나 개별 문자로 남습니다.
          </div>
        </div>
      </div>
    </div>
  )
}

// —— 특수 토큰 · chat template ——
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
          <div style={{ fontSize: 15, fontWeight: 600 }}>chat template · encode 전 문자열 조립</div>
          <div className="dim" style={{ fontSize: 13 }}>
            역할별 특수 토큰이 문장 사이에 끼어 들어갑니다. 이 결과 문자열을 tokenizer.encode()에 넣으면 정수 시퀀스가 나와요.
            템플릿이 시작 토큰까지 이미 넣는 경우(Llama 3)에는 encode의 특수 토큰 자동 추가를 꺼야(transformers 기준 <span className="mono">add_special_tokens=False</span>) BOS가 두 번 들어가지 않습니다.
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
            <button onClick={() => setMsgs(msgs.filter((_, k) => k !== i))} title="삭제">×</button>
          </div>
        ))}
        <button onClick={() => setMsgs([...msgs, { role: 'user', content: '' }])} style={{ alignSelf: 'flex-start' }}>+ 메시지</button>
      </div>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>
        template 적용 결과 (특수 토큰 강조)
      </div>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{highlightSpecial(output)}</pre>

      <div className="mono dim" style={{ fontSize: 11, marginTop: 14, marginBottom: 6 }}>
        Llama 3 계열의 대표 특수 토큰 (참고 · Meta 공식 tokenizer.json)
      </div>
      <div className="special-tokens">
        {[
          ['<|begin_of_text|>', '문장 전체 시작'],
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
