import { useEffect, useRef, useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'

type Stage = {
  id: string
  title: string
  where: string
  detail: string
  color: string
}

const stages: Stage[] = [
  {
    id: 'input',
    title: '프롬프트 입력',
    where: 'CPU (호스트 메모리)',
    detail: '"오늘 날씨는" 이라는 UTF-8 바이트 열이 CPU 메모리에 있음.',
    color: '#9a9aa8',
  },
  {
    id: 'tokenize',
    title: '① 토크나이저',
    where: 'CPU',
    detail: '문자열을 BPE 병합 규칙으로 [12034, 5821, 12] 같은 정수 시퀀스로 변환.',
    color: '#7c5cff',
  },
  {
    id: 'copy',
    title: 'PCIe 전송',
    where: 'CPU → GPU',
    detail: '토큰 id 텐서를 GPU HBM으로 복사. 여기서 병목이 자주 생김.',
    color: '#ff8c5a',
  },
  {
    id: 'embed',
    title: '② 임베딩 lookup',
    where: 'GPU HBM',
    detail: '[vocab, d] 임베딩 행렬에서 해당 행들을 뽑아 [seq_len, d] 텐서를 만듦.',
    color: '#ffb84d',
  },
  {
    id: 'attn',
    title: '③ Attention',
    where: 'GPU Tensor Core',
    detail: 'Q·Kᵀ / √d → softmax → V. Multi-head 병렬. KV 캐시에 K, V 저장.',
    color: '#00ffb0',
  },
  {
    id: 'ffn',
    title: '④ FFN / MLP',
    where: 'GPU Tensor Core',
    detail: '확대(d → 4d) → 활성화 → 축소(4d → d). 이 층이 파라미터의 대부분.',
    color: '#00d4ff',
  },
  {
    id: 'stack',
    title: '× N 블록 반복',
    where: 'GPU',
    detail: '위 두 서브층을 32~80번 반복. 각 반복마다 HBM에서 가중치를 스트리밍.',
    color: '#5bffc9',
  },
  {
    id: 'logits',
    title: '⑤ 최종 Linear → logits',
    where: 'GPU',
    detail: '마지막 은닉 벡터를 vocab 크기(예: 128,000)로 사영. [seq_len, vocab].',
    color: '#ff5c7c',
  },
  {
    id: 'sample',
    title: 'softmax + 샘플링',
    where: 'GPU (또는 CPU)',
    detail: '마지막 위치의 logits에 temperature → softmax → top-p → 하나 뽑기.',
    color: '#ffb84d',
  },
  {
    id: 'append',
    title: '토큰 반환 · 루프',
    where: 'CPU',
    detail: '뽑힌 토큰 id를 문자로 되돌리고, 다시 시퀀스 끝에 붙여 처음부터 반복.',
    color: '#00ffb0',
  },
]

export function FullPipelineChapter() {
  const [idx, setIdx] = useState(0)
  const [running, setRunning] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    timer.current = window.setInterval(() => {
      setIdx((i) => {
        if (i >= stages.length - 1) {
          setRunning(false)
          return i
        }
        return i + 1
      })
    }, 1200)
    return () => {
      if (timer.current) window.clearInterval(timer.current)
    }
  }, [running])

  return (
    <>
      <ChapterHeader
        eyebrow="14 · 통합"
        title="한 토큰이 GPU 사이클로 번역되는 여정"
        lead="지금까지의 모든 조각을 한 줄로 이어봅시다. '오늘 날씨는' 이라는 4~5개 토큰이 어떻게 '맑음' 이라는 다음 토큰이 되어 돌아오는지."
      />

      <section className="section">
        <div className="hstack">
          <button className={running ? '' : 'primary'} onClick={() => setRunning((r) => !r)}>
            {running ? '⏸ pause' : '▶ 재생'}
          </button>
          <button
            onClick={() => {
              setRunning(false)
              setIdx(0)
            }}
          >
            reset
          </button>
          <span className="chip">step {idx + 1}/{stages.length}</span>
        </div>

        <div className="card padded" style={{ marginTop: 20 }}>
          {stages.map((s, i) => {
            const active = i === idx
            const done = i < idx
            return (
              <div
                key={s.id}
                onClick={() => setIdx(i)}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '32px 200px 1fr',
                  gap: 14,
                  padding: '12px 10px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: active ? '#0a1512' : 'transparent',
                  border: `1px solid ${active ? s.color + '77' : 'transparent'}`,
                  opacity: done ? 0.55 : 1,
                  transition: 'all 200ms ease',
                  margin: '2px 0',
                }}
              >
                <div
                  className="mono"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: active ? s.color : '#151519',
                    color: active ? '#001' : 'var(--text-mute)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: active ? s.color : 'var(--text)' }}>{s.title}</div>
                  <div className="mono dim" style={{ fontSize: 11 }}>{s.where}</div>
                </div>
                <div className="dim" style={{ fontSize: 13, alignSelf: 'center' }}>{s.detail}</div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="section">
        <h3>정리: 왜 이런 구조인가</h3>
        <div className="grid-2">
          <Q q="왜 첫 토큰이 오래 걸리나?" a="처음엔 KV 캐시가 비어 있어 모든 토큰의 K, V를 계산해야 함(prefill). 이후는 마지막 토큰 하나만 계산." />
          <Q q="왜 배치가 저렴한가?" a="가중치를 한 번 로드해 여러 시퀀스에 재사용. 메모리 바운드 커널에서 처리량이 배수로 증가." />
          <Q q="왜 GPU가 없으면 느린가?" a="Tensor Core만큼 대량 MAC을 병렬로 실행할 회로가 CPU엔 없음. 곱셈 자체보다 병렬성이 부족." />
          <Q q="왜 컨텍스트 늘리면 급격히 느려지나?" a="Attention의 Q·Kᵀ가 O(N²). 128k 토큰이면 활성 메모리와 연산이 폭증." />
          <Q q="왜 양자화가 도움 되나?" a="HBM 대역폭 병목이라 가중치 크기가 작아지면 그만큼 빠르게 스트리밍됨. 4-bit면 fp16 대비 4배." />
          <Q q="왜 답이 매번 다를 수 있나?" a="모델 forward는 결정적. 다양성은 마지막 sampling 단계의 randomness에서 온다." />
        </div>
      </section>

      <section className="section">
        <div className="callout">
          <b>여기까지 오셨다면</b> — 이제 프롬프트 한 개를 던졌을 때 실리콘 위에서 무엇이 실제로 일어나는지
          층별로 그릴 수 있게 된 겁니다. 다음 단계는: 이 조각을 직접 코드로 구현해 보기 (nanoGPT, llama.cpp 코드 읽기).
        </div>
      </section>
    </>
  )
}

function Q({ q, a }: { q: string; a: string }) {
  return (
    <div className="card">
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{q}</div>
      <div className="dim" style={{ fontSize: 13 }}>{a}</div>
    </div>
  )
}
