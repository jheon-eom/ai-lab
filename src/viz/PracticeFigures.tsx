/**
 * 실전 설계 장의 본문 그림. 숫자는 본문 · 실습과 같은 값을 쓴다.
 * - 지연 타임라인: 본문의 TPOT 20 ms × 500토큰, 실습 기본값 TTFT 600 ms
 * - 꼬리 지연: 실습의 가상 요청 20건(1초 × 18건, 8초, 12초)과 같은 P95 계산(정렬 후 ceil(0.95 × 건수)번째)
 * 색만으로 뜻을 전하지 않도록 상태는 글자(관련 ✓, 무관, 느린 2건)로도 적는다.
 */
import type { ComponentType, ReactNode } from 'react'
import type { PracticeFigureId } from '../chapters/practical-content'

const C = {
  box: '#040907',
  panel: '#050a08',
  border: 'var(--border-strong)',
  line: '#b6bfc4',
  text: 'var(--text)',
  dim: 'var(--text-dim)',
  mute: 'var(--text-mute)',
  accent: '#00ffb0',
  violet: '#b8b2fc',
  warn: '#f2af55',
}
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'

function Figure({ label, caption, width, height, children }: {
  label: string
  caption: ReactNode
  width: number
  height: number
  children: ReactNode
}) {
  return (
    <figure className="practice-figure">
      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`}>
          {children}
        </svg>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

function Arrow({ id, color = C.line }: { id: string; color?: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill={color} />
    </marker>
  )
}

/** 제목과 한 줄 설명을 가진 상자. (x, y)는 왼쪽 위. */
function Box({ x, y, w, h = 44, title, sub, stroke = C.border, dashed }: {
  x: number
  y: number
  w: number
  h?: number
  title: string
  sub?: string
  stroke?: string
  dashed?: boolean
}) {
  const cx = x + w / 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={7} fill={C.box} stroke={stroke} strokeDasharray={dashed ? '4 3' : undefined} />
      <text x={cx} y={sub ? y + 19 : y + h / 2 + 4} fill={C.text} fontSize="12.5" textAnchor="middle">{title}</text>
      {sub && (
        <text x={cx} y={y + 34} fill={C.mute} fontSize="10" textAnchor="middle" fontFamily={MONO}>{sub}</text>
      )}
    </g>
  )
}

/* ── 한국어 RAG ① 준비 · 검색 · 답변과 실패가 생기는 자리 ─────────── */
function RagPipelineFigure() {
  const arrow = 'url(#rag-flow-arr)'
  const line = { stroke: C.line, strokeWidth: 1.5, markerEnd: arrow }
  return (
    <Figure
      width={790}
      height={312}
      label="RAG 흐름: 문서를 미리 정규화하고 조각으로 나눠 색인에 넣는다. 질문이 오면 권한과 버전으로 후보를 거르고, 키워드 검색과 의미 검색 결과를 RRF로 합쳐 상위 k개를 답변 생성에 넘긴다. 필요한 문서가 상위 k개에 없으면 검색 실패, 찾은 문서를 잘못 옮기면 답변 실패다."
      caption={
        <>
          실패는 두 자리에서 생깁니다. <b>필요한 문서를 못 찾았으면 검색을</b>,{' '}
          <b>찾았는데 잘못 옮겼으면 답변 단계를</b> 고칩니다.
        </>
      }
    >
      <defs>
        <Arrow id="rag-flow-arr" />
        <Arrow id="rag-flow-warn" color={C.warn} />
      </defs>

      {/* 미리 준비 */}
      <text x={10} y={14} fill={C.dim} fontSize="11" fontFamily={MONO}>미리 준비 · 문서가 바뀔 때마다 다시</text>
      <Box x={10} y={24} w={100} title="문서" sub="현행 · 폐기 · 권한" />
      <Box x={132} y={24} w={104} title="정규화 · 조각" sub="NFC · 버전 · 권한" />
      <Box x={258} y={24} w={112} title="검색 색인" sub="키워드 · 벡터" />
      <line x1={110} y1={46} x2={130} y2={46} {...line} />
      <line x1={236} y1={46} x2={256} y2={46} {...line} />

      {/* 단계 묶음 */}
      <text x={120} y={102} fill={C.violet} fontSize="11.5" fontFamily={MONO}>검색 단계</text>
      <rect x={120} y={108} width={402} height={124} rx={10} fill="none" stroke={C.violet} strokeDasharray="5 4" />
      <text x={590} y={102} fill={C.accent} fontSize="11.5" fontFamily={MONO}>답변 단계</text>
      <rect x={590} y={108} width={190} height={124} rx={10} fill="none" stroke={C.accent} strokeDasharray="5 4" />

      {/* 질문마다 */}
      <Box x={10} y={148} w={92} title="질문" sub="한국어 문장" stroke={C.accent} />
      <Box x={132} y={148} w={104} title="후보 거르기" sub="권한 · 버전" />
      <Box x={258} y={120} w={112} title="키워드 검색" sub="한국어 분석기" />
      <Box x={258} y={176} w={112} title="의미 검색" sub="검색용 임베딩" />
      <Box x={392} y={148} w={118} title="RRF로 합치기" sub="순위로 합산" />
      <Box x={605} y={148} w={160} title="답변 생성" sub="고른 문서를 입력에 넣어" />

      <line x1={314} y1={68} x2={314} y2={118} stroke={C.line} strokeWidth={1.2} strokeDasharray="3 3" markerEnd={arrow} />
      <line x1={102} y1={170} x2={130} y2={170} {...line} />
      <line x1={236} y1={162} x2={256} y2={146} {...line} />
      <line x1={236} y1={178} x2={256} y2={194} {...line} />
      <line x1={370} y1={146} x2={390} y2={162} {...line} />
      <line x1={370} y1={194} x2={390} y2={178} {...line} />
      <line x1={510} y1={170} x2={603} y2={170} {...line} />
      <text x={556} y={162} fill={C.text} fontSize="11" textAnchor="middle" fontFamily={MONO}>상위 k개</text>

      {/* 실패가 생기는 자리 */}
      <line x1={321} y1={258} x2={321} y2={236} stroke={C.warn} strokeWidth={1.3} markerEnd="url(#rag-flow-warn)" />
      <text x={321} y={274} fill={C.warn} fontSize="12" textAnchor="middle">검색 실패 · 필요한 문서가 상위 k개에 없다</text>
      <text x={321} y={294} fill={C.dim} fontSize="11" textAnchor="middle">→ 분석기 · 용어 사전 · 조각 나누기를 고친다</text>
      <line x1={685} y1={258} x2={685} y2={236} stroke={C.warn} strokeWidth={1.3} markerEnd="url(#rag-flow-warn)" />
      <text x={685} y={274} fill={C.warn} fontSize="12" textAnchor="middle">답변 실패 · 잘못 옮겼다</text>
      <text x={685} y={294} fill={C.dim} fontSize="11" textAnchor="middle">→ 생성 · 추출 · 검증을 고친다</text>
    </Figure>
  )
}

/* ── 한국어 RAG ② P@k와 R@k는 분모가 다르다 ──────────────────── */
function RagMetricsFigure() {
  const slots = [
    { rank: 1, relevant: true },
    { rank: 2, relevant: false },
    { rank: 3, relevant: true },
    { rank: 4, relevant: false },
  ]
  const answers = [
    { name: '문서 A', note: '1위에서 찾음', found: true },
    { name: '문서 C', note: '3위에서 찾음', found: true },
    { name: '문서 D', note: '상위 4개 밖', found: false },
  ]
  const bracket = (x1: number, x2: number, y: number, color: string) => (
    <path d={`M${x1},${y} v8 H${x2} v-8`} fill="none" stroke={color} strokeWidth={1.3} />
  )
  return (
    <Figure
      width={720}
      height={214}
      label="정밀도와 재현율의 분모 비교: 상위 4자리 중 관련 문서는 2개라 P@4는 2÷4로 50%. 정답 집합 3개 중 상위 4개에서 2개를 찾아 R@4는 2÷3으로 약 67%."
      caption={
        <>
          분자는 둘 다 “상위 k개에서 찾은 관련 문서 수”입니다. <b>정밀도는 결과 자리 수 k로</b>,{' '}
          <b>재현율은 관련 문서 전체 수로</b> 나눕니다.
        </>
      }
    >
      <text x={20} y={24} fill={C.violet} fontSize="11.5" fontFamily={MONO}>검색 결과 상위 4자리 (k = 4)</text>
      {slots.map((s, i) => {
        const x = 20 + i * 88
        return (
          <g key={s.rank}>
            <rect x={x} y={36} width={78} height={58} rx={7} fill={C.box} stroke={s.relevant ? C.accent : C.border} />
            <text x={x + 39} y={56} fill={C.mute} fontSize="10.5" textAnchor="middle" fontFamily={MONO}>{s.rank}위</text>
            <text x={x + 39} y={78} fill={s.relevant ? C.accent : C.mute} fontSize="12.5" textAnchor="middle">
              {s.relevant ? '관련 ✓' : '무관'}
            </text>
          </g>
        )
      })}
      {bracket(20, 362, 106, C.violet)}
      <text x={191} y={140} fill={C.text} fontSize="13" textAnchor="middle">정밀도 P@4 = 2 ÷ <tspan fill={C.violet}>4자리</tspan> = 50%</text>
      <text x={191} y={162} fill={C.dim} fontSize="11" textAnchor="middle">결과 중 쓸모 있는 비율</text>

      <text x={420} y={24} fill={C.accent} fontSize="11.5" fontFamily={MONO}>정답 집합 · 관련 문서 3개</text>
      {answers.map((a, i) => {
        const x = 420 + i * 92
        return (
          <g key={a.name}>
            <rect x={x} y={36} width={84} height={58} rx={7} fill={C.box} stroke={a.found ? C.accent : C.warn} strokeDasharray={a.found ? undefined : '4 3'} />
            <text x={x + 42} y={58} fill={C.text} fontSize="12.5" textAnchor="middle">{a.name}</text>
            <text x={x + 42} y={78} fill={a.found ? C.mute : C.warn} fontSize="10.5" textAnchor="middle" fontFamily={MONO}>{a.note}</text>
          </g>
        )
      })}
      {bracket(420, 688, 106, C.accent)}
      <text x={554} y={140} fill={C.text} fontSize="13" textAnchor="middle">재현율 R@4 = 2 ÷ <tspan fill={C.accent}>3개</tspan> ≈ 67%</text>
      <text x={554} y={162} fill={C.dim} fontSize="11" textAnchor="middle">필요한 문서 중 찾은 비율</text>

      <text x={360} y={200} fill={C.mute} fontSize="11" textAnchor="middle">
        k를 늘리면 재현율은 오를 수 있지만, 무관한 문서도 함께 들어와 정밀도가 내려가기 쉽습니다.
      </text>
    </Figure>
  )
}

/* ── 운영 ① 첫 글자까지와 끝날 때까지 ────────────────────────── */
function LatencyTimelineFigure() {
  const ttft = 0.6,
    tokens = 500,
    tpotMs = 20
  const done = ttft + (tokens * tpotMs) / 1000 // 10.6초
  const x0 = 40,
    x1 = 720,
    maxS = 11
  const sx = (s: number) => x0 + (s / maxS) * (x1 - x0)
  const bar = { y: 66, h: 34 }
  return (
    <Figure
      width={760}
      height={198}
      label={`요청 한 건의 시간 막대: 0.6초에 첫 글자가 보이고(TTFT), 그 뒤 출력 ${tokens}토큰이 토큰 사이 간격 ${tpotMs} ms로 나와 약 ${done.toFixed(1)}초에 끝난다.`}
      caption={
        <>
          눈금은 실제 비율입니다. <b>첫 글자는 0.6초에 보여도</b>, 500토큰 답변은{' '}
          <b>약 {done.toFixed(1)}초</b>에 끝납니다. 대부분은 TTFT가 아니라 토큰을 하나씩 쓰는 시간이에요.
        </>
      }
    >
      {/* 시점 표시 */}
      <text x={x0} y={20} fill={C.dim} fontSize="11" fontFamily={MONO}>요청 보냄 · 0초</text>
      <line x1={x0} y1={26} x2={x0} y2={bar.y} stroke={C.line} strokeWidth={1.2} />
      <line x1={sx(ttft)} y1={40} x2={sx(ttft)} y2={bar.y} stroke={C.warn} strokeWidth={1.4} />
      <text x={sx(ttft) + 7} y={50} fill={C.warn} fontSize="11.5">첫 글자 보임 · {ttft}초</text>
      <line x1={sx(done)} y1={26} x2={sx(done)} y2={bar.y} stroke={C.violet} strokeWidth={1.4} />
      <text x={sx(done) + 4} y={20} fill={C.violet} fontSize="11.5" textAnchor="end">답변 끝 · {done.toFixed(1)}초</text>

      {/* 막대 */}
      <rect x={x0} y={bar.y} width={sx(ttft) - x0} height={bar.h} fill={C.warn} fillOpacity={0.28} stroke={C.warn} />
      <rect x={sx(ttft)} y={bar.y} width={sx(done) - sx(ttft)} height={bar.h} fill={C.violet} fillOpacity={0.14} stroke={C.violet} />
      {Array.from({ length: 10 }, (_, i) => (
        <line key={i} x1={sx(ttft + i + 1)} y1={bar.y + bar.h - 6} x2={sx(ttft + i + 1)} y2={bar.y + bar.h} stroke={C.violet} strokeOpacity={0.6} />
      ))}
      <text x={(sx(ttft) + sx(done)) / 2} y={bar.y + 21} fill={C.text} fontSize="12.5" textAnchor="middle">
        출력 {tokens}토큰 × 토큰 사이 간격 {tpotMs} ms ≈ {(tokens * tpotMs) / 1000}초
      </text>

      {/* 각 구간을 정하는 것 */}
      <text x={x0} y={122} fill={C.warn} fontSize="11">TTFT를 정하는 것: 검색 · 대기열 · 프롬프트 읽기</text>
      <text x={sx(done)} y={122} fill={C.violet} fontSize="11" textAnchor="end">TPOT를 정하는 것: 모델 크기 · 메모리 대역폭</text>
      <text x={sx(done)} y={138} fill={C.mute} fontSize="10" textAnchor="end" fontFamily={MONO}>작은 눈금 1개 = 1초 = 50토큰</text>

      {/* 시간축 */}
      <line x1={x0} y1={158} x2={x1} y2={158} stroke={C.border} />
      {[0, 2, 4, 6, 8, 10].map((s) => (
        <g key={s}>
          <line x1={sx(s)} y1={158} x2={sx(s)} y2={163} stroke={C.line} />
          <text x={sx(s)} y={178} fill={C.mute} fontSize="10.5" textAnchor="middle" fontFamily={MONO}>{s}초</text>
        </g>
      ))}
    </Figure>
  )
}

/* ── 운영 ② 평균과 P95 ───────────────────────────────────── */
function TailLatencyFigure() {
  const samples = [...Array.from({ length: 18 }, () => 1), 8, 12]
  const sorted = [...samples].sort((a, b) => a - b)
  const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length // 1.9
  const p95Index = Math.ceil(0.95 * sorted.length) - 1 // 19번째 → 0부터 18
  const p95 = sorted[p95Index] // 8
  const left = 60,
    base = 196,
    top = 34,
    maxS = 12,
    step = 31,
    barW = 21
  const sy = (s: number) => base - (s / maxS) * (base - top)
  const bx = (i: number) => left + i * step + 5
  const right = left + sorted.length * step
  return (
    <Figure
      width={720}
      height={250}
      label={`가상 요청 20건을 빠른 순으로 세운 막대: 18건은 1초, 나머지 두 건은 8초와 12초. 평균은 ${mean.toFixed(1)}초지만 P95는 정렬해서 19번째 값인 ${p95}초.`}
      caption={
        <>
          평균 {mean.toFixed(1)}초만 보면 빨라 보이지만, <b>P95는 {p95}초</b>입니다. 이 장 실습의 가상 요청
          20건과 같은 값이에요. 실제로는 표본이 이보다 훨씬 많아야 P95가 안정됩니다.
        </>
      }
    >
      {/* 세로축 */}
      <line x1={left} y1={top - 6} x2={left} y2={base} stroke={C.border} />
      {[0, 4, 8, 12].map((s) => (
        <g key={s}>
          <line x1={left - 4} y1={sy(s)} x2={left} y2={sy(s)} stroke={C.line} />
          <text x={left - 8} y={sy(s) + 4} fill={C.mute} fontSize="10.5" textAnchor="end" fontFamily={MONO}>{s}초</text>
        </g>
      ))}

      {/* 막대 */}
      {sorted.map((s, i) => {
        const slow = s > 1
        return (
          <rect key={i} x={bx(i)} y={sy(s)} width={barW} height={base - sy(s)} rx={2}
            fill={slow ? C.warn : C.violet} fillOpacity={slow ? 0.55 : 0.4} stroke={slow ? C.warn : C.violet} strokeWidth={0.8} />
        )
      })}
      <text x={bx(18) + barW / 2} y={sy(8) - 6} fill={C.warn} fontSize="11" textAnchor="middle" fontFamily={MONO}>8초</text>
      <text x={bx(19) + barW / 2} y={sy(12) - 6} fill={C.warn} fontSize="11" textAnchor="middle" fontFamily={MONO}>12초</text>

      {/* 평균선과 P95선 */}
      <line x1={left} y1={sy(mean)} x2={right} y2={sy(mean)} stroke={C.text} strokeDasharray="5 4" strokeWidth={1.2} />
      <text x={left + 8} y={sy(mean) - 6} fill={C.text} fontSize="11.5">평균 {mean.toFixed(1)}초</text>
      <line x1={left} y1={sy(p95)} x2={bx(p95Index)} y2={sy(p95)} stroke={C.warn} strokeDasharray="5 4" strokeWidth={1.2} />
      <text x={left + 8} y={sy(p95) - 6} fill={C.warn} fontSize="11.5">P95 {p95}초 · 정렬해서 19번째 요청</text>

      {/* 아래 묶음 */}
      <path d={`M${bx(0)},${base + 8} v6 H${bx(17) + barW} v-6`} fill="none" stroke={C.violet} strokeWidth={1.2} />
      <text x={(bx(0) + bx(17) + barW) / 2} y={base + 32} fill={C.dim} fontSize="11" textAnchor="middle">1초 × 18건 · 빠른 순으로 정렬</text>
      <path d={`M${bx(18)},${base + 8} v6 H${bx(19) + barW} v-6`} fill="none" stroke={C.warn} strokeWidth={1.2} />
      <text x={(bx(18) + bx(19) + barW) / 2} y={base + 32} fill={C.warn} fontSize="11" textAnchor="middle">느린 2건</text>
    </Figure>
  )
}

const figures: Record<PracticeFigureId, ComponentType> = {
  'rag-pipeline': RagPipelineFigure,
  'rag-metrics': RagMetricsFigure,
  'latency-timeline': LatencyTimelineFigure,
  'tail-latency': TailLatencyFigure,
}

export function PracticeFigure({ id }: { id: PracticeFigureId }) {
  const Chosen = figures[id]
  return <Chosen />
}
