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
          시작은 문자 단위입니다. 코퍼스에서 <b>가장 자주 붙어 다니는 두 조각</b>을 하나로 합치는 과정을 반복합니다.
          이 <b>병합 규칙</b>이 어휘(vocab)를 만들어요. 실제 GPT-4의 vocab 크기는 <b>~10만</b>.
        </p>
        <BpeDemo />
      </section>

      <section className="section">
        <h3>토큰화 시뮬레이션</h3>
        <p>실제 GPT 토크나이저에 가까운 방식으로 시뮬레이션합니다(휴리스틱, 완전 정확하지 않음).</p>
        <TokenizeDemo />
      </section>

      <section className="section">
        <h3>왜 이게 중요한가</h3>
        <div className="card">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li>비용/속도는 <b>토큰 수</b>에 정비례합니다. 문자 수가 아닙니다.</li>
            <li>한국어·이모지·코드는 영어보다 토큰이 훨씬 많이 나옵니다. (문자당 ~2~3 토큰)</li>
            <li>모델의 <b>컨텍스트 길이</b>도 토큰 단위(예: 200k tokens). 문자로는 약 60~80만.</li>
            <li>같은 문장이라도 공백·대소문자 차이로 다른 토큰 id가 됩니다.</li>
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
