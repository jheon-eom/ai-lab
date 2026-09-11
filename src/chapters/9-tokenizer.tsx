import { useMemo, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

export function TokenizerChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="09 · LLM 파이프라인 ①"
        title="토크나이저: 문자열을 정수로"
        lead="LLM은 문자를 모릅니다. 오직 정수(token id)만 이해해요. 토크나이저는 문자열을 '자주 같이 나오는 조각' 단위로 쪼개서 각 조각을 정수로 매핑합니다."
      />

      <section className="section">
        <h3>Byte-Pair Encoding(BPE) 감 잡기</h3>
        <p>
          시작은 문자(정확히는 바이트) 단위입니다. 코퍼스에서 <b>가장 자주 붙어 다니는 두 조각</b>을 하나로 합치는 과정을 반복합니다.
          이 <b>병합 규칙</b>이 어휘(vocab)를 만들어요. vocab 크기는 모델마다 다릅니다 — GPT-4(o200k)는 <b>약 20만</b>,
          Llama 3는 <b>128K</b>, 예전 GPT-2/3는 <b>~5만</b> 수준이었습니다.
        </p>
        <BpeDemo />
        <BpePairFrequency />
      </section>

      <section className="section">
        <h3>토큰화 시뮬레이션</h3>
        <div className="callout warn">
          <b>주의</b>: 아래 데모의 <span className="mono">pseudoTokenize</span>는 실제 BPE 토크나이저가 아니라
          <b> 데모용 휴리스틱</b>입니다. 결과 토큰 수·경계·id는 tiktoken/SentencePiece 같은 실제 토크나이저와 다릅니다.
          토큰 개수는 <b>정확한 값이 아니라 감각용 근사</b>로 봐주세요.
        </div>
        <TokenizeDemo />
      </section>

      <section className="section">
        <h3>왜 이게 중요한가</h3>
        <div className="card">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li>비용/속도는 <b>토큰 수</b>에 정비례합니다. 문자 수가 아닙니다.</li>
            <li>영어가 아닌 언어·이모지·소스 코드는 대체로 <b>문자당 토큰이 더 많이</b> 나옵니다.
              다만 배수는 <b>토크나이저마다 크게 다릅니다</b> — 예전 GPT-2/3에서는 한글이 문자당 2~3 토큰까지 갔지만,
              Llama 3(128K vocab)나 o200k처럼 다국어 코퍼스로 학습된 최신 토크나이저는 그 격차가 훨씬 줄었습니다.
              단정하지 말고 실제 모델의 tokenizer로 재보는 습관이 안전합니다.</li>
            <li>모델의 <b>컨텍스트 길이</b>도 토큰 단위(예: 128k, 200k tokens). 문자 수 환산은 언어·토크나이저에 따라 달라집니다.</li>
            <li>같은 문장이라도 공백·대소문자·유니코드 정규화 차이로 다른 토큰 id가 됩니다.</li>
          </ul>
        </div>
      </section>
    </>
  )
}

function BpeDemo() {
  const [text] = useState('lower lowest slowest slower')
  const [step, setStep] = useState(0)

  const stages = useMemo(() => {
    // simulate merges for demo
    const s0 = text.split('').map((c) => (c === ' ' ? '␣' : c))
    const s1 = s0.join('').replaceAll('lo', 'lo·').split('·').flatMap((chunk) => (chunk.startsWith('lo') ? ['lo', ...chunk.slice(2).split('')] : chunk.split('')))
    const s2 = mergePair(s1, 'e', 'r')
    const s3 = mergePair(s2, 'e', 's')
    const s4 = mergePair(s3, 'es', 't')
    const s5 = mergePair(s4, 'lo', 'w')
    return [s0, s1, s2, s3, s4, s5]
  }, [text])

  const labels = ['character', 'merge: l+o', 'merge: e+r', 'merge: e+s', 'merge: es+t', 'merge: lo+w']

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
              background: tok === '␣' ? 'transparent' : '#101014',
              border: tok === '␣' ? '1px dashed #333' : '1px solid var(--border)',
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
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, padding: 10, background: '#050505', border: '1px solid var(--border)', borderRadius: 8 }}>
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
                background: highlighted ? '#0d3a2c' : t === '␣' ? 'transparent' : '#101014',
                border: highlighted ? '1px solid var(--accent)' : t === '␣' ? '1px dashed #333' : '1px solid var(--border)',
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
                  <div style={{ height: 14, background: '#0a0a0a', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${(cnt / maxCount) * 100}%`,
                        height: '100%',
                        background: isTop ? 'var(--accent)' : '#7c5cff77',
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

  const colors = ['#00ffb033', '#7c5cff33', '#ffb84d33', '#ff5c7c33', '#00d4ff33']

  return (
    <div className="card padded">
      <textarea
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
  let i = 0
  const re = /^([A-Za-z]+|\d+|\s+|[^\w\s])/
  while (i < s.length) {
    const rest = s.slice(i)
    const m = re.exec(rest)
    if (m && /[A-Za-z]/.test(m[1])) {
      let chunk = m[1]
      // break long words
      while (chunk.length > 4) {
        out.push({ text: chunk.slice(0, 4), id: hash(chunk.slice(0, 4)) })
        chunk = chunk.slice(4)
      }
      if (chunk) out.push({ text: chunk, id: hash(chunk) })
      i += m[1].length
    } else if (m && /\s/.test(m[1])) {
      out.push({ text: m[1], id: hash(m[1]) })
      i += m[1].length
    } else if (m) {
      out.push({ text: m[1], id: hash(m[1]) })
      i += m[1].length
    } else {
      // Korean/CJK: often 2~3 tokens per char in real tokenizers
      const ch = rest[0]
      const bytes = new TextEncoder().encode(ch)
      for (const b of bytes) out.push({ text: `·${b.toString(16)}`, id: b })
      i += 1
    }
  }
  return out
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0x7fffffff
  return h % 100000
}
