import { LabShortcut } from '../components/LabShortcut'
import { useMemo, useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'

export function PrecisionChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="06 · 하드웨어"
        title="정밀도: FP32에서 INT4까지"
        lead="모델은 숫자 수십억 개입니다. 숫자 하나를 적는 데 칸을 적게 쓰면, 같은 메모리에 더 큰 모델을 올리고 더 빨리 읽을 수 있습니다. 대신 숫자가 조금 부정확해집니다. 이 장은 그 맞바꿈을 다룹니다."
      />

      <LabShortcut anchor="precision-why" label="직접 살펴보기" />

      <LearningObjectives items={[
        '숫자 하나를 적는 비트 수가 모델의 크기를 정한다는 것을 계산으로 보인다.',
        'FP32 · FP16 · FP8 · INT4 같은 이름을 읽고, 비트를 줄이면 무엇을 얻고 무엇을 잃는지 말한다.',
        '양자화를 "촘촘한 눈금의 값을 듬성듬성한 눈금으로 옮겨 적는 일"로 설명한다.',
        '가중치 하나의 작은 오차가 입력과 곱해지고 더해지면서 출력에서 커지거나 지워질 수 있음을 설명한다.',
        '왜 학습은 16비트, 로컬 실행은 4비트가 흔한지 이유를 말한다.',
      ]} />

      <ChapterTerms ids={['quantization', 'weight', 'parameter', 'floating-point', 'kv-cache']} />

      <section id="precision-why" className="section">
        <h2>숫자 하나를 몇 칸에 적을까</h2>
        <p>
          컴퓨터는 모든 숫자를 0 또는 1이 들어가는 칸에 적습니다. 이 칸 하나가 <b>비트</b>입니다.
          칸이 많을수록 더 촘촘한 값을 구분해 적을 수 있습니다. 1mm 눈금 자와 1cm 눈금 자의 차이와 같습니다.
          1cm 자로 재면 3.7cm는 "4cm"라고 적을 수밖에 없습니다. 이 촘촘함의 정도를 <b>정밀도</b>라고 부릅니다.
        </p>
        <p>
          숫자가 몇 개뿐이라면 칸을 넉넉히 써도 됩니다. 그런데 모델은 숫자(<Term id="weight">가중치</Term>)가 수십억 개입니다.
          그래서 <b>숫자 하나에 쓰는 칸 수가 곧 모델의 크기</b>가 됩니다. 가중치가 700억 개인 모델(흔히 「70B」, 곧 <Term id="parameter">파라미터</Term> 700억 개라고 부릅니다)로 계산해 보면 이렇습니다.
        </p>
        <pre>{`모델 크기 = 가중치 개수 × 비트 수 ÷ 8
(8비트 = 1바이트)

32비트:  700억 × 32 ÷ 8 = 280 GB
16비트:  700억 × 16 ÷ 8 = 140 GB
 4비트:  700억 ×  4 ÷ 8 =  35 GB`}</pre>
        <p>
          메모리 계층 장에서 본 대로, 모델은 메모리에 올라가야 하고 토큰 하나를 만들 때마다 메모리에서 읽어야 합니다.
          크기가 1/4이 되면 필요한 메모리도, 매번 읽어야 할 양도 1/4이 됩니다. 비트를 줄이려는 이유가 여기에 있습니다.
          메모리 계층 장의 계산을 그대로 이어 보면 이렇습니다.
        </p>
        <pre>{`8B 모델을 H100(3.35 TB/s)에서 돌릴 때, 단어 하나의 최소 시간
16비트:  16 GB       ÷ 3.35 TB/s ≈ 4.8 ms
 4비트:  약 4~5 GB   ÷ 3.35 TB/s ≈ 1.2~1.5 ms`}</pre>
        <p>
          같은 GPU에서 단어를 만드는 속도의 상한이 <b>약 3~4배</b>로 올라갑니다. 4비트 쪽이 딱 4 GB가 아니라 4~5 GB인 것은
          양자화에 필요한 부가 정보(눈금 간격 등)가 함께 저장되기 때문입니다. 이 크기면 시작 장에서 말한 대로 16 GB 메모리
          노트북에도 들어갑니다.
        </p>
      </section>

      <section id="precision-formats" className="section">
        <h2>형식 비교</h2>
        <p>
          이름은 이렇게 읽습니다. <b>FP</b>(floating point, <Term id="floating-point">부동소수점</Term>)는 소수점이 있는 수를 적는 방식이고, <b>INT</b>(integer)는 정수만 적는 방식입니다.
          뒤의 숫자가 비트 수입니다. FP16은 "소수를 16비트로", INT4는 "정수를 4비트로"라는 뜻입니다.
          4비트로는 0과 1의 조합이 16가지뿐이라, 값을 16단계로만 구분할 수 있습니다.
        </p>
        <div className="grid-2">
          {formats.map((f) => (
            <div key={f.name} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{f.name}</div>
                <span className="chip">{f.bits}비트</span>
              </div>
              <div className="dim" style={{ fontSize: 13, margin: '6px 0 12px' }}>{f.desc}</div>
              <div className="kv">
                <div>범위</div>
                <b>{f.range}</b>
                <div>정밀도</div>
                <b>{f.precision}</b>
                <div>70B 모델</div>
                <b>{f.model70b}</b>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="precision-where" className="section">
        <h2>어디에 무엇을 쓰나</h2>
        <div className="callout">
          <b>4비트가 어디에나 쓰이는 것은 아닙니다.</b> 학습은 16비트(fp16/bf16)가 표준이고(합산처럼 정밀도가 꼭 필요한 곳은 32비트), 일부에 8비트(FP8)를 섞어 씁니다.
          가중치를 아주 조금씩 고쳐 가야 해서 촘촘한 눈금이 필요하기 때문입니다.
          클라우드의 대형 모델 서비스도 16비트나 8비트가 많습니다. 4비트(INT4, Q4라고도 씁니다)는
          <b> 내 컴퓨터에서 직접 돌릴 때</b>와 GPU 한 대로 서비스할 때 널리 씁니다.
        </div>
        <div className="callout warn">
          <b>"4비트 70B ≈ 35 GB"는 가중치만 센 최솟값입니다.</b> 실제로 돌리려면 여기에 양자화에 필요한 부가 정보,
          대화가 길어질수록 커지는 저장소(<Term id="kv-cache">KV 캐시</Term>, 메모리 계층 장에서 봤고 어텐션 장에서 자세히 다룹니다), 계산 중간값 같은 것이 더 올라갑니다.
          대화가 길면 KV 캐시가 가중치보다 커지기도 합니다.
          그래서 "모델 파일 크기가 메모리보다 작으니 돌아간다"는 계산은 대체로 낙관적입니다.
        </div>
      </section>

      <section id="precision-quant" className="section">
        <h2>양자화: 촘촘한 눈금에서 듬성듬성한 눈금으로</h2>
        <p>
          <Term id="quantization">양자화</Term>는 정밀하게 적힌 값을 눈금 수가 적은 형식으로 옮겨 적는 일입니다. 방법은 이렇습니다.
        </p>
        <ol style={{ color: 'var(--text-dim)', lineHeight: 1.9, paddingLeft: 20, maxWidth: 780 }}>
          <li><b>눈금 간격을 정합니다.</b> 이 간격을 스케일(s)이라고 합니다.</li>
          <li><b>값마다 가장 가까운 눈금의 번호를 적습니다.</b> 저장되는 것은 이 번호(정수)뿐입니다.</li>
          <li><b>쓸 때는 번호에 간격을 곱해 되돌립니다.</b> 되돌린 값은 원래 값과 조금 다릅니다. 이 차이가 양자화 오차입니다.</li>
        </ol>
        <p>
          식으로 쓰면 저장할 때 <span className="mono">q = round(x / s) + z</span>, 되돌릴 때{' '}
          <span className="mono">x' = s · (q − z)</span>입니다. <span className="mono">round</span>는 반올림이고,
          <span className="mono"> z</span>(zero-point)는 0이 몇 번 눈금에 오는지를 맞추는 값입니다.
          비트가 적을수록 눈금 수가 줄고, 간격이 넓어지고, 오차가 커집니다. 아래에서 직접 바꿔 보세요.
        </p>
        <p>
          z는 실수 0이 어느 정수 칸에 놓이는지를 정합니다(0은 항상 정확히 한 칸에 떨어집니다).
          아래 데모들은 0을 가운데 둔 가장 단순한 <b>대칭 눈금(z = 0)</b>을 씁니다. b비트라면 −(2^(b−1) − 1)부터 +(2^(b−1) − 1)까지의 정수를 씁니다. 그래서 데모의 4비트는 16칸이 아니라 <b>15칸(−7 … +7)</b>만 씁니다. 남은 한 칸(−8)까지 쓰면 0을 가운데 둘 수 없기 때문입니다. 실제 형식 중에는 16칸을 다 쓰는 것도 있습니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 4비트에서 3비트로 한 비트만 줄이면 계단 폭(스텝 크기)은 몇 배쯤 될까요?
          아래에서 두 버튼을 번갈아 눌러 "스텝 크기" 칩을 비교해 보세요.
        </div>
        <QuantGridDemo />
        <QuantDemo />
      </section>

      <section id="precision-propagation" className="section">
        <h2>가중치의 오차는 출력에서 어떻게 보이나</h2>
        <p>
          위에서 본 것은 값 하나의 오차였습니다. 모델은 그 값을 그대로 쓰지 않고 <b>입력과 곱해서 더합니다</b>.
          그래서 출력에 나타나는 오차는 (가중치 오차 × 입력)을 모두 더한 값입니다.
          가중치 하나하나의 오차는 작아도, 입력이 크면 커지고 여러 항이 같은 방향이면 쌓입니다. 반대 방향이면 서로 지워지기도 합니다.
        </p>
        <QuantErrorDemo />
        <div className="callout">
          <b>튀는 가중치 하나가 나머지를 망칩니다.</b> 눈금 간격(scale)은 가장 큰 값에 맞춰 정해집니다.
          큰 값 하나가 섞이면 눈금이 듬성듬성해져, 작은 가중치 대부분이 0 근처의 몇 칸에 몰립니다.
          그래서 실제 양자화는 행렬 전체가 아니라 작은 묶음마다 눈금을 따로 잡고, 중요한 층에는 비트를 더 줍니다.
        </div>
      </section>

      <AdvancedSection
        id="precision-fp32"
        title="FP32의 32칸은 어떻게 나뉘나: 부호 · 지수 · 가수"
        summary="소수점이 있는 수를 0과 1로 적는 방법. 값을 넣고 비트가 어떻게 바뀌는지 봅니다."
        prereq="위 '숫자 하나를 몇 칸에 적을까'를 읽고 오면 충분합니다."
      >
        <section className="section">
          <p>
            아주 큰 수와 아주 작은 수를 같은 칸 수로 적으려고, 컴퓨터는 과학에서 쓰는 표기법(예: 6.02 × 10²³)과 같은 방식을 씁니다.
            32칸을 세 부분으로 나눕니다. <b>부호</b> 1칸은 양수인지 음수인지, <b>지수</b> 8칸은 수의 크기 규모(소수점의 위치),
            <b> 가수</b> 23칸은 유효숫자를 담습니다. 소수점의 위치가 수에 따라 움직여서 floating point(<Term id="floating-point">부동소수점</Term>)라고 부릅니다.
            16비트 형식 둘의 차이도 이 나눔에 있습니다. BF16은 지수에 8칸, 가수에 7칸을 써서 fp16보다 표현 범위가 넓고 정밀도는 낮습니다.
          </p>
          <Fp32Demo />
        </section>
      </AdvancedSection>

      <Quiz
        chapterId="precision"
        questions={[
          {
            q: '70B 파라미터 모델을 16비트(FP16)로 저장하면 가중치만 약 140 GB입니다. 같은 모델을 4비트(INT4)로 바꾸면 가중치는 몇 GB에 가장 가까운가?',
            options: ['약 17.5 GB', '약 35 GB', '약 70 GB', '약 280 GB'],
            answer: 1,
            explain: '700억 × 4비트 ÷ 8 = 35 GB. 비트 수가 1/4이면 크기도 1/4입니다. 양자화에 필요한 부가 정보 때문에 실제로는 조금 더 큽니다.',
            review: { label: '숫자 하나를 몇 칸에 적을까', href: 'precision-why' },
          },
          {
            q: '양자화(quantization)의 기본 아이디어는?',
            options: [
              '압축 파일처럼 크기를 줄였다가, 쓸 때 원래 값으로 정확히 되돌린다',
              '값을 눈금 간격 s로 나눠 가장 가까운 눈금 번호(정수)로 저장하고, 쓸 때 s를 곱해 근사값으로 되돌린다',
              '크기가 작은 가중치를 0으로 바꿔 아예 지운다',
              '모든 가중치에서 소수점 아래를 버리고 정수 부분만 남긴다',
            ],
            answer: 1,
            explain: '저장할 때 q = round(x/s) + z, 되돌릴 때 x\' = s·(q−z). 눈금 간격 s가 넓을수록 오차도 커집니다. 압축 파일과 달리 되돌린 값은 원래 값과 조금 다르고, 작은 가중치를 지우는 것은 가지치기라는 다른 기법입니다. 소수점 아래를 그냥 버리는 것이 아니라 눈금 간격으로 나눈 뒤 반올림합니다.',
            review: { label: '양자화', href: 'precision-quant' },
          },
          {
            q: '내 컴퓨터에서 직접 돌리거나 GPU 한 대로 서비스할 때 4비트 양자화가 자주 쓰이는 이유로 가장 알맞은 것은?',
            options: [
              '학습도 4비트로 하는 것이 표준이라 그대로 가져다 쓰면 되어서',
              '가중치가 차지하는 메모리와 읽어야 할 양이 크게 줄어, 같은 장치에 더 큰 모델을 올릴 수 있어서',
              '4비트로 바꿔도 모델의 답이 16비트와 항상 똑같아서',
              '4비트 계산은 반올림을 덜 해서 16비트보다 더 정확해서',
            ],
            answer: 1,
            explain: '4비트로 낮추면 메모리와 읽는 양이 16비트의 1/4 수준이 됩니다. 학습은 보통 16비트로 하고, 4비트로 낮추면 오차가 생기므로 답의 품질은 직접 확인해야 합니다.',
            review: { label: '어디에 무엇을 쓰나', href: 'precision-where' },
          },
          {
            q: '같은 4비트 양자화인데, 가중치 행렬에 유난히 큰 값 하나가 섞이자 출력 오차가 크게 늘었습니다. 가장 알맞은 이유는?',
            options: [
              '큰 값은 눈금 범위를 벗어나 0으로 잘리고 그 오차가 출력에 남기 때문',
              '눈금 간격이 큰 값에 맞춰 넓어져 작은 가중치들이 거칠게 표현되기 때문',
              '큰 값을 담느라 나머지 가중치에 배정되는 비트 수가 줄어들기 때문',
              '큰 가중치와 곱해지는 입력 벡터까지 함께 4비트로 양자화되기 때문',
            ],
            answer: 1,
            explain: '눈금 간격은 가장 큰 절댓값을 기준으로 정해집니다. 큰 값 하나 때문에 간격이 넓어지면 작은 가중치 여러 개가 같은 눈금이나 0으로 뭉개지고, 그 오차가 입력과 곱해져 출력에 쌓입니다. 그래서 실제로는 작은 묶음마다 눈금을 따로 잡습니다.',
            review: { label: '가중치의 오차는 출력에서 어떻게 보이나', href: 'precision-propagation' },
          },
        ]}
      />
    </>
  )
}

function QuantGridDemo() {
  const [bits, setBits] = useState(4)
  // 본문의 q = round(x / s) + z 에서 z = 0인 대칭 눈금: 정수 −qmax … +qmax, 0이 정확히 한 칸에 놓인다.
  const qmax = 2 ** (bits - 1) - 1
  const levels = 2 * qmax + 1
  const range = 4 // ±4
  const scale = range / qmax
  const gridValues = Array.from({ length: levels }, (_, i) => (i - qmax) * scale)

  // sample continuous points
  const samples = 60
  const points = Array.from({ length: samples }, (_, i) => {
    const x = -range + (i / (samples - 1)) * 2 * range
    // find nearest grid value
    let best = gridValues[0]
    let bestDist = Math.abs(x - best)
    for (const g of gridValues) {
      const d = Math.abs(x - g)
      if (d < bestDist) { best = g; bestDist = d }
    }
    return { x, q: best, err: x - best }
  })

  const W = 640
  const H = 260
  const padL = 40
  const padR = 20
  const padT = 20
  const padB = 40
  const toX = (v: number) => padL + ((v + range) / (2 * range)) * (W - padL - padR)
  const toY = (v: number) => H - padB - ((v + range) / (2 * range)) * (H - padT - padB)

  // 가장 가까운 눈금까지의 거리는 최대 간격의 절반
  const maxErr = scale / 2

  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>양자화 격자 (Quantization Grid)</div>
          <div className="dim" style={{ fontSize: 13 }}>
            연속 값(대각선)이 이산 격자(가로선)로 <b>스냅</b>되면서 계단이 됩니다. 비트가 적을수록 계단 폭이 넓어져요.
          </div>
        </div>
        <div className="hstack">
          {[8, 4, 3, 2].map((b) => (
            <button key={b} className={bits === b ? 'primary' : ''} onClick={() => setBits(b)}>
              {b}비트
            </button>
          ))}
        </div>
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="양자화 격자: 실수 값이 가장 가까운 격자점으로 옮겨지는 모습" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 540, width: '100%', maxWidth: 780 }}>
          {/* grid lines for quant levels */}
          {gridValues.map((g) => (
            <line
              key={`gh${g}`}
              x1={padL} y1={toY(g)}
              x2={W - padR} y2={toY(g)}
              stroke="#b8b2fc33"
              strokeDasharray="2 3"
            />
          ))}
  
          {/* axes */}
          <line x1={padL} y1={toY(0)} x2={W - padR} y2={toY(0)} stroke="#1a4434" />
          <line x1={toX(0)} y1={padT} x2={toX(0)} y2={H - padB} stroke="#1a4434" />
  
          {/* identity line (original x) */}
          <line
            x1={toX(-range)} y1={toY(-range)}
            x2={toX(range)} y2={toY(range)}
            stroke="#00ffb055" strokeWidth="1.5"
          />
  
          {/* quantized step function */}
          {gridValues.map((g, i) => {
            const half = scale / 2
            const x0 = Math.max(-range, g - half)
            const x1 = Math.min(range, g + half)
            return (
              <line
                key={`step${i}`}
                x1={toX(x0)} y1={toY(g)}
                x2={toX(x1)} y2={toY(g)}
                stroke="#00ffb0"
                strokeWidth="2.5"
              />
            )
          })}
  
          {/* error segments */}
          {points.filter((_, i) => i % 3 === 0).map((p, i) => (
            <line
              key={`err${i}`}
              x1={toX(p.x)} y1={toY(p.x)}
              x2={toX(p.x)} y2={toY(p.q)}
              stroke="#ff9fa9" strokeWidth="1" opacity="0.7"
            />
          ))}
  
          {/* axis labels */}
          <text x={W - padR - 6} y={toY(0) - 6} fill="#b0b8bd" fontSize="10" textAnchor="end" fontFamily="ui-monospace">원래 값</text>
          <text x={toX(0) + 6} y={padT + 12} fill="#b0b8bd" fontSize="10" fontFamily="ui-monospace">양자화한 값</text>
  
          <text x={toX(range)} y={H - padB + 14} fill="#b0b8bd" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">
            +{range}
          </text>
          <text x={toX(-range)} y={H - padB + 14} fill="#b0b8bd" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">
            −{range}
          </text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 10 }}>
        <span className="chip">레벨 수: {levels} (−{qmax} … +{qmax})</span>
        <span className="chip">스텝 크기: {scale.toFixed(3)}</span>
        <span className="chip" style={{ color: maxErr > 0.3 ? 'var(--danger)' : maxErr > 0.1 ? 'var(--warn)' : 'var(--accent)' }}>
          최대 오차: ±{maxErr.toFixed(3)}
        </span>
      </div>

      <div className="hstack" style={{ marginTop: 8 }}>
        <span className="mono mute" style={{ fontSize: 11 }}>
          <span style={{ color: '#00ffb0' }}>■</span> 양자값
          <span style={{ marginLeft: 12, color: '#b8b2fc' }}>┈</span> 격자선
          <span style={{ marginLeft: 12, color: '#ff9fa9' }}>│</span> 반올림 오차
        </span>
      </div>
    </div>
  )
}

const formats = [
  {
    name: 'FP32',
    bits: 32,
    desc: '과학 계산의 오랜 표준. 가장 정밀하지만 가장 큽니다.',
    range: '±3.4×10³⁸',
    precision: '~7자리 유효숫자',
    model70b: '280 GB',
  },
  {
    name: 'FP16 / BF16',
    bits: 16,
    desc: '지금 학습과 추론의 표준. BF16은 정밀도를 조금 내주고 표현 범위를 넓힌 변형입니다.',
    range: '±6.5×10⁴ (fp16) / ±3.4×10³⁸ (bf16)',
    precision: '~3자리 (fp16) / ~2자리 (bf16)',
    model70b: '140 GB',
  },
  {
    name: 'FP8',
    bits: 8,
    desc: '최신 GPU(H100/H200)가 회로 수준에서 지원합니다. 학습에도 쓰이기 시작했습니다.',
    range: '±448 (E4M3)',
    precision: '~1자리',
    model70b: '70 GB',
  },
  {
    name: 'INT8',
    bits: 8,
    desc: '실수가 아니라 정수 256단계. 스케일을 곱해 실수를 근사하는 양자화의 오래된 기본형.',
    range: '−128 ~ 127',
    precision: '정수 256단계',
    model70b: '70 GB (가중치만 센 값)',
  },
  {
    name: 'INT4 (Q4)',
    bits: 4,
    desc: '내 컴퓨터에서 돌릴 때 널리 씁니다. 값을 16단계로만 구분합니다.',
    range: '−8 ~ 7',
    precision: '정수 16단계',
    model70b: '~35 GB (가중치만 센 값)',
  },
]

function Fp32Demo() {
  const [val, setVal] = useState(3.14)
  const bits = useMemo(() => {
    const buf = new ArrayBuffer(4)
    new Float32Array(buf)[0] = val
    const u = new Uint32Array(buf)[0]
    return u.toString(2).padStart(32, '0')
  }, [val])

  const sign = bits[0]
  const exp = bits.slice(1, 9)
  const mant = bits.slice(9)

  // 세 구역을 다시 값으로 읽기: (−1)^sign × 1.mantissa × 2^(exponent − 127)
  const expRaw = parseInt(exp, 2)
  const mantValue = 1 + parseInt(mant, 2) / 2 ** 23
  const stored = Math.fround(val)
  const isNormal = expRaw > 0 && expRaw < 255

  return (
    <div className="card padded">
      <div className="hstack" style={{ marginBottom: 14 }}>
        <span className="dim mono" style={{ fontSize: 12 }}>value</span>
        <input aria-label="변환할 실수 값"
          type="number"
          value={val}
          step="0.1"
          style={{ width: 160 }}
          onChange={(e) => setVal(Number(e.target.value))}
        />
        <button onClick={() => setVal(Math.random() * 200 - 100)}>random</button>
      </div>

      <div className="mono" style={{ letterSpacing: '0.05em', fontSize: 14, wordBreak: 'break-all' }}>
        <span style={{ color: '#ff9fa9' }}>{sign}</span>
        <span style={{ color: 'var(--text-mute)' }}> </span>
        <span style={{ color: '#b8b2fc' }}>{exp}</span>
        <span style={{ color: 'var(--text-mute)' }}> </span>
        <span style={{ color: 'var(--accent)' }}>{mant}</span>
      </div>
      <div className="mono dim" style={{ fontSize: 11, marginTop: 6 }}>
        <span style={{ color: '#ff9fa9' }}>부호 1비트</span> ·{' '}
        <span style={{ color: '#b8b2fc' }}>지수 8비트</span> ·{' '}
        <span style={{ color: 'var(--accent)' }}>가수 23비트</span>
      </div>

      {isNormal ? (
        <div className="mono dim" style={{ fontSize: 12, marginTop: 12, lineHeight: 1.8 }}>
          <span style={{ color: '#b8b2fc' }}>지수 비트 = {expRaw}</span> → {expRaw} − 127 = {expRaw - 127}
          {' · '}
          <span style={{ color: 'var(--accent)' }}>가수 = {mantValue.toFixed(7)}</span>
          <br />
          값 = {sign === '1' ? '−' : '+'}{mantValue.toFixed(7)} × 2^{expRaw - 127} = <b>{stored}</b>
          <br />
          <span className="mute">
            {stored === val
              ? '이 값은 FP32로 정확히 담깁니다.'
              : `입력한 값(${val})과 미세하게 다릅니다. 가수 23비트로 담을 수 있는 가장 가까운 수이기 때문입니다.`}
          </span>
        </div>
      ) : (
        <div className="mono mute" style={{ fontSize: 12, marginTop: 12 }}>
          지수 비트가 모두 0이거나 모두 1인 값(0, 아주 작은 수, 무한대 등)은 위 공식과 다른 특수 규칙으로 읽습니다.
        </div>
      )}
    </div>
  )
}

function QuantDemo() {
  const [values] = useState(() => Array.from({ length: 12 }, () => (Math.random() * 4 - 2).toFixed(3)).map(Number))
  const [bits, setBits] = useState(4)
  const levels = 2 ** bits
  const max = Math.max(...values.map(Math.abs)) || 1
  // 1-bit(부호 이진) 특수 처리: 레벨 두 개(±max)만, scale=max
  const denom = levels >= 4 ? levels / 2 - 1 : 1
  const scale = max / denom

  const q = values.map((v) => {
    if (bits === 1) return v >= 0 ? 1 : -1
    return Math.round(v / scale)
  })
  const deq = q.map((qi) => (bits === 1 ? qi * max : qi * scale))

  return (
    <div className="card padded quantization-table-panel">
      <div className="hstack">
        <span className="dim">비트 수</span>
        {[8, 4, 2, 1].map((b) => (
          <button key={b} className={bits === b ? 'primary' : ''} onClick={() => setBits(b)}>
            {b}
          </button>
        ))}
        <span className="chip">쓰는 눈금: {bits === 1 ? '2개 (±1)' : `${2 * denom + 1}개 (−${denom} … +${denom})`}</span>
        <span className="chip">눈금 간격: {(bits === 1 ? max : scale).toFixed(3)}</span>
        {bits === 1 && <span className="chip" style={{ color: 'var(--warn)' }}>1비트 · 부호만 남김</span>}
      </div>

      <table style={{ width: '100%', marginTop: 16, fontSize: 13 }}>
        <thead>
          <tr style={{ color: 'var(--text-dim)' }}>
            <th style={{ textAlign: 'left', padding: '6px 10px' }}>원본 x</th>
            <th style={{ textAlign: 'left', padding: '6px 10px' }}>양자 q</th>
            <th style={{ textAlign: 'left', padding: '6px 10px' }}>복원 x'</th>
            <th style={{ textAlign: 'left', padding: '6px 10px' }}>오차</th>
          </tr>
        </thead>
        <tbody className="mono">
          {values.map((v, i) => {
            const err = Math.abs(v - deq[i])
            return (
              <tr key={i}>
                <td style={cell}>{v.toFixed(3)}</td>
                <td style={{ ...cell, color: 'var(--accent)' }}>{q[i]}</td>
                <td style={cell}>{deq[i].toFixed(3)}</td>
                <td style={{ ...cell, color: err > 0.5 ? 'var(--danger)' : err > 0.1 ? 'var(--warn)' : 'var(--text-mute)' }}>
                  {err.toFixed(3)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const cell: React.CSSProperties = { padding: '6px 10px', borderBottom: '1px solid var(--border)' }

// 작은 행렬 곱에서 가중치 양자화 오차가 출력으로 전달되는 모습. 모델 품질 점수가 아니라 수치 오차만 보여준다.
const QE_W: number[][] = [
  [0.82, -0.31, 0.07, 0.55],
  [-0.64, 0.12, 0.91, -0.08],
  [0.23, -0.77, -0.45, 0.36],
]
const QE_OUTLIER = { row: 1, col: 2, value: 6 }
const QE_INPUTS: { id: string; label: string; x: number[] }[] = [
  { id: 'small', label: '작은 입력', x: [0.2, -0.1, 0.3, 0.1] },
  { id: 'ones', label: '모두 1', x: [1, 1, 1, 1] },
  { id: 'large', label: '큰 입력', x: [3, -2, 4, 1] },
]
const QE_BITS = [8, 6, 4, 3, 2]

function QuantErrorDemo() {
  const [bits, setBits] = useState(4)
  const [inputId, setInputId] = useState('ones')
  const [outlier, setOutlier] = useState(false)

  const x = QE_INPUTS.find((i) => i.id === inputId)!.x
  const W = QE_W.map((row, r) => row.map((v, c) => (outlier && r === QE_OUTLIER.row && c === QE_OUTLIER.col ? QE_OUTLIER.value : v)))
  // 대칭 균일 양자화: 가장 큰 절댓값이 가장 바깥 눈금에 오도록 간격을 정한다.
  const maxAbs = Math.max(...W.flat().map(Math.abs))
  const levels = 2 ** (bits - 1) - 1
  const scale = maxAbs / levels
  const Wq = W.map((row) => row.map((v) => Math.max(-levels, Math.min(levels, Math.round(v / scale))) * scale))

  const y = W.map((row) => row.reduce((a, w, i) => a + w * x[i], 0))
  const yq = Wq.map((row) => row.reduce((a, w, i) => a + w * x[i], 0))
  const errs = y.map((v, i) => yq[i] - v)
  const maxErr = Math.max(...errs.map(Math.abs))
  const axis = Math.max(...y.map(Math.abs), ...yq.map(Math.abs), 0.001)
  const zeroed = W.flat().filter((v, i) => v !== 0 && Wq.flat()[i] === 0).length

  return (
    <div className="card padded quant-err">
      <div className="hstack" style={{ flexWrap: 'wrap', gap: 14 }}>
        <div className="hstack" role="radiogroup" aria-label="가중치 비트 수">
          <span className="dim">비트</span>
          {QE_BITS.map((b) => (
            <button key={b} type="button" role="radio" aria-checked={bits === b} className={bits === b ? 'primary' : ''} onClick={() => setBits(b)}>
              {b}
            </button>
          ))}
        </div>
        <div className="hstack" role="radiogroup" aria-label="입력 벡터">
          <span className="dim">입력 x</span>
          {QE_INPUTS.map((i) => (
            <button key={i.id} type="button" role="radio" aria-checked={inputId === i.id} className={inputId === i.id ? 'primary' : ''} onClick={() => setInputId(i.id)}>
              {i.label}
            </button>
          ))}
        </div>
        <label className="hstack" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={outlier} onChange={(e) => setOutlier(e.target.checked)} />
          <span className="dim">튀는 가중치 하나 넣기 (6.0)</span>
        </label>
      </div>

      <div className="hstack" style={{ flexWrap: 'wrap', marginTop: 12 }}>
        <span className="chip">눈금 간격 {scale.toFixed(3)}</span>
        <span className="chip">가중치 하나의 최대 오차 {(scale / 2).toFixed(3)}</span>
        <span className="chip" style={zeroed > 0 ? { color: 'var(--warn)', borderColor: '#f2af5555' } : undefined}>
          0으로 뭉개진 가중치 {zeroed} / {W.flat().length}
        </span>
      </div>

      <div className="quant-err-grid">
        <div>
          <div className="mono dim quant-err-label">가중치 W (위: 원본 · 아래: 양자화 후)</div>
          <div className="quant-err-matrix" role="table" aria-label="가중치 행렬: 원본과 양자화 후 값">
            {W.map((row, r) => (
              <div key={r} className="quant-err-row" role="row">
                {row.map((v, c) => {
                  const dw = Wq[r][c] - v
                  // 칸의 붉은 정도 = 이 가중치 오차가 최대 오차(간격의 절반)에 얼마나 가까운가
                  const heat = Math.min(1, Math.abs(dw) / (scale / 2 || 1))
                  return (
                    <div
                      key={c}
                      className="quant-err-cell"
                      role="cell"
                      style={{ backgroundColor: `rgba(254,170,179, ${(heat * 0.35).toFixed(2)})` }}
                      title={`원본 ${v.toFixed(2)} · 양자화 후 ${Wq[r][c].toFixed(3)} · 오차 ${dw.toFixed(3)}`}
                    >
                      <span className="mono">{v.toFixed(2)}</span>
                      <span className="mono quant-err-q">{Wq[r][c].toFixed(2)}</span>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="mono dim quant-err-label" style={{ marginTop: 8 }}>
            x = [{x.join(', ')}]
          </div>
        </div>

        <div>
          <div className="mono dim quant-err-label">출력 y = W · x</div>
          <div className="quant-output-scroll" data-scroll-region role="region" aria-label="출력 원본과 양자화 결과 비교 표" tabIndex={0}>
          <table className="quant-err-out">
            <thead>
              <tr>
                <th scope="col">행</th>
                <th scope="col">원본</th>
                <th scope="col">양자화 후</th>
                <th scope="col">오차</th>
                <th scope="col" aria-hidden="true" />
              </tr>
            </thead>
            <tbody className="mono">
              {y.map((v, i) => (
                <tr key={i}>
                  <th scope="row">y{i + 1}</th>
                  <td>{v.toFixed(3)}</td>
                  <td>{yq[i].toFixed(3)}</td>
                  <td style={{ color: Math.abs(errs[i]) > 0.5 ? 'var(--danger)' : Math.abs(errs[i]) > 0.1 ? 'var(--warn)' : 'var(--text-dim)' }}>
                    {errs[i] >= 0 ? '+' : ''}
                    {errs[i].toFixed(3)}
                  </td>
                  <td className="quant-err-bars" aria-hidden="true">
                    <span className="quant-err-bar orig" style={{ width: `${(Math.abs(v) / axis) * 100}%` }} />
                    <span className="quant-err-bar quant" style={{ width: `${(Math.abs(yq[i]) / axis) * 100}%` }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.7 }}>
            출력 오차의 최댓값은 <b className="mono">{maxErr.toFixed(3)}</b>입니다.
            가중치 하나의 오차 한계({(scale / 2).toFixed(3)})보다{' '}
            {maxErr > scale / 2 ? '큽니다. 입력과 곱해지고 여러 항이 더해졌기 때문입니다.' : '작습니다. 입력이 작거나 오차끼리 서로 지워졌기 때문입니다.'}
          </div>
        </div>
      </div>

      <div className="mono mute" style={{ fontSize: 11, marginTop: 10 }}>
        막대: 위 = 원본, 아래 = 양자화 후 (절댓값 기준). 작은 행렬 곱의 수치 오차이며, 실제 모델의 답변 품질을 잰 것이 아닙니다.
      </div>
    </div>
  )
}
