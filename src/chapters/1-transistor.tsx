import { LabShortcut } from '../components/LabShortcut'
import { useState } from 'react'
import { ChapterHeader } from '../components/ChapterHeader'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'

export function TransistorChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="01 · 하드웨어"
        title="트랜지스터: 세상에서 가장 작은 스위치"
        lead="AI의 모든 연산은 결국 이 스위치가 열고 닫힘의 결과입니다. 게이트 전압으로 소스↔드레인 사이에 전자가 흐르거나 막힙니다."
      />

      <LabShortcut anchor="transistor-mosfet" label="직접 살펴보기" />

      <LearningObjectives items={[
        '트랜지스터가 gate 전압으로 source-drain 사이를 여닫는 "전기 스위치"임을 설명한다.',
        '스위치의 켜짐/꺼짐이 어떻게 0과 1(전압)의 물리적 기반이 되는지 말할 수 있다.',
        '"3nm"가 마케팅 노드 이름이지 실제 채널 길이가 아니라는 사실을 안다.',
        '트랜지스터 수가 많고 스위칭이 빠를수록 왜 곧 "곱셈을 더 많이 할 수 있다"로 이어지는지 감각을 갖는다.',
      ]} />

      <section id="transistor-mosfet" className="section">
        <h2>MOSFET 한 개</h2>
        <p>
          현대 칩은 <b>MOSFET</b>(금속-산화막-반도체 전계효과 트랜지스터)이라는 스위치를
          수백억 개 붙여놓은 것입니다. Gate에 전압을 걸면 채널이 형성되고 Drain↔Source 사이가 통합니다.
          걸지 않으면 절연되어 흐르지 않습니다. 지금은 <b>켜짐/꺼짐이 1/0의 재료</b>라고만 기억해 두세요.
          정확히는 논리값 0과 1이 스위치 상태 자체가 아니라 <b>스위치들이 만들어 낸 출력 전압</b>인데, 그 이야기는 다음 장에서 이어집니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> Gate를 HIGH로 바꾸면 초록 점(전자)은 Source와 Drain 중 어느 쪽에서 어느 쪽으로 움직일까요?
          그림에서 V+가 어느 쪽에 붙어 있는지 보고 답한 뒤 버튼을 눌러 확인해 보세요.
        </div>
        <TransistorDemo />
        <div className="callout">
          <b>방향 읽는 법</b>: 데모는 p형 기판 위의 <b>nMOS</b>이고 초록 점은 <b>전자</b>입니다. 전자는 음전하라
          GND 쪽 Source에서 V+ 쪽 Drain으로 끌려갑니다. 회로도에서 말하는 관습적 <b>전류(양전하 기준)</b>는 그 반대인 Drain→Source 방향이에요.
          pMOS에서는 캐리어가 정공이라 방향이 뒤집힙니다.
        </div>
        <div className="callout">
          게이트 한 단이 출력을 바꾸는 데 걸리는 시간은 대략 <b>10 피코초</b> 수준(자릿수 감각)입니다.
          H100 GPU에는 약 <b>800억 개</b>의 트랜지스터가 있습니다.
        </div>
        <p className="dim" style={{ fontSize: 13 }}>
          그림은 원리를 보이기 위한 평면형 단면입니다. 요즘 공정의 트랜지스터는 채널을 지느러미처럼 세우거나(FinFET)
          게이트로 사방을 감싼(GAA) 입체 구조지만, "게이트 전압으로 채널을 여닫는다"는 원리는 같습니다.
        </p>
      </section>

      <section id="transistor-scale" className="section">
        <h2>얼마나 작은가</h2>
        <p>
          "3 nm"가 얼마나 작은지 감이 잘 안 옵니다. 익숙한 크기와 로그 스케일로 비교해 보세요 —
          트랜지스터 게이트 하나는 <b>바이러스보다 작고, 실리콘 원자 약 70개를 나란히 놓은 길이</b>입니다.
        </p>
        <ScaleComparison />
      </section>

      <section id="transistor-node" className="section">
        <h2>스케일 감각</h2>
        <div className="grid-2">
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11, letterSpacing: '0.14em' }}>NODE</div>
            <div style={{ fontSize: 22, fontWeight: 600, margin: '6px 0' }}>"3 nm"</div>
            <div className="dim" style={{ fontSize: 13 }}>
              "3nm"는 <b>공정 노드/세대 이름</b>일 뿐, 실제 게이트 물리 길이는 아닙니다.
              3nm급 노드의 실제 게이트 길이는 대체로 10~20 nm대이고, 마케팅 명칭과 물리적 치수는 오래전 분리됐어요.
              이후 2nm급처럼 이름은 계속 작아지지만 이 사정은 같습니다.
            </div>
          </div>
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11, letterSpacing: '0.14em' }}>SWITCHING</div>
            <div style={{ fontSize: 22, fontWeight: 600, margin: '6px 0' }}>~10<sup>11</sup> Hz</div>
            <div className="dim" style={{ fontSize: 13 }}>
              트랜지스터 하나의 스위칭 속도 감각. 실제 클럭이 GHz 수준인 것은 한 클럭 안에 게이트 수십 단이
              차례로 바뀌어야 하고, 여기에 배선 지연과 발열·전력 제약이 겹치기 때문입니다.
            </div>
          </div>
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11, letterSpacing: '0.14em' }}>ENERGY / SWITCH</div>
            <div style={{ fontSize: 22, fontWeight: 600, margin: '6px 0' }}>E ≈ C·V²</div>
            <div className="dim" style={{ fontSize: 13 }}>
              스위칭 한 번은 아주 작은 축전기를 충·방전하는 일이라 에너지가 C·V²에 비례합니다.
              한 번은 극히 작지만 수백억 개가 초당 수십억 번까지 바뀌므로, 칩 전체로는 수백 W(H100 최대 약 700 W)가 됩니다.
            </div>
          </div>
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11, letterSpacing: '0.14em' }}>PER CHIP</div>
            <div style={{ fontSize: 22, fontWeight: 600, margin: '6px 0' }}>80,000,000,000</div>
            <div className="dim" style={{ fontSize: 13 }}>
              H100 한 개당 트랜지스터 수. 이걸로 병렬 곱셈기를 만든다.
            </div>
          </div>
        </div>
      </section>

      <section id="transistor-ai" className="section">
        <h2>왜 이게 AI와 관계 있는가</h2>
        <p>
          AI에서 실제로 소모되는 하드웨어 연산은 <b>가중치×입력의 덧셈(MAC)</b>입니다.
          이 연산은 결국 여러 개의 트랜지스터로 만든 가산기·곱셈기 회로가 수행합니다.
          <b> 트랜지스터가 빠르고 작을수록 같은 시간에 더 많은 곱셈을 할 수 있고</b>,
          그것이 곧 "더 큰 모델을 더 빨리 추론"과 동의어입니다.
        </p>
      </section>

      <Quiz
        chapterId="transistor"
        questions={[
          {
            q: 'nMOS 트랜지스터는 어떤 조건에서 source↔drain이 통(通)하는가?',
            options: [
              'gate 전압이 낮아(0) 채널이 사라졌을 때',
              'gate 전압이 높아(1) 채널이 형성됐을 때',
              'gate 전압과 무관하게 drain 전압만 높을 때',
              'gate를 source와 같은 전압에 묶어 뒀을 때',
            ],
            answer: 1,
            explain: 'nMOS는 gate에 충분한 양전압이 걸리면 채널이 형성되어 도통합니다. gate가 source와 같은 전압이면 채널이 없어 drain 전압이 높아도 흐르지 않아요. 이 켜짐/꺼짐이 논리 1/0을 만드는 재료입니다.',
            review: { label: 'MOSFET 한 개', href: 'transistor-mosfet' },
          },
          {
            q: '"3nm 공정"이라는 이름이 뜻하는 것은?',
            options: [
              '트랜지스터 게이트의 실제 물리 길이가 3nm라는 뜻',
              '세대(노드) 이름일 뿐이고 실제 게이트 길이는 10~20nm대',
              '트랜지스터 하나가 차지하는 칸의 한 변이 3nm라는 뜻',
              '이웃한 금속 배선 사이의 최소 간격이 3nm라는 뜻',
            ],
            answer: 1,
            explain: '공정 노드 이름과 실제 물리 치수는 오래전에 분리됐어요. 게이트 길이도, 배선 간격도 3nm가 아닙니다. 마케팅 명칭입니다.',
            review: { label: '스케일 감각', href: 'transistor-node' },
          },
          {
            q: '트랜지스터가 더 작고 빠르게 만들어질수록 AI에 좋은 이유로 가장 알맞은 것은?',
            options: [
              '스위칭 에너지가 0이 되어 전력 제약이 사라지기 때문',
              '같은 면적에 MAC 회로를 더 많이 넣어 병렬 처리량이 커지기 때문',
              '트랜지스터 하나가 0과 1 말고 더 많은 값을 담게 되기 때문',
              '클럭이 스위칭 속도와 똑같이 수백 GHz로 올라가기 때문',
            ],
            answer: 1,
            explain: '핵심은 "면적당 MAC 밀도". 스위칭 속도와 밀도가 곧 병렬 곱셈 처리량, 즉 학습·추론 속도로 이어져요. 작아져도 에너지는 0이 아니고, 클럭은 게이트 수십 단과 발열 때문에 GHz 수준에 머뭅니다.',
            review: { label: '왜 이게 AI와 관계 있는가', href: 'transistor-ai' },
          },
        ]}
      />
    </>
  )
}

function TransistorDemo() {
  const [gate, setGate] = useState(false)
  const on = gate
  return (
    <div className="card padded">
      <div className="hstack" style={{ justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>MOSFET 스위치</div>
          <div className="dim" style={{ fontSize: 13 }}>
            Gate 전압을 켜면 Source와 Drain 사이에 채널이 열립니다.
          </div>
        </div>
        <button className={on ? 'primary' : ''} onClick={() => setGate((g) => !g)}>
          Gate {on ? 'HIGH (1)' : 'LOW (0)'}
        </button>
      </div>

      <div className="hscroll-inner diagram-scroll">
        <svg role="img" aria-label="MOSFET 단면도: 소스·게이트·드레인과 게이트 전압에 따라 열리는 채널" viewBox="0 0 520 220" style={{ minWidth: 440, width: '100%', height: 220, marginTop: 20 }}>
          <defs>
            <linearGradient id="wire" x1="0" x2="1">
              <stop offset="0" stopColor={on ? '#00ffb0' : '#2b3a45'} />
              <stop offset="1" stopColor={on ? '#00ffb0' : '#2b3a45'} />
            </linearGradient>
          </defs>
          {/* silicon */}
          <rect x="60" y="140" width="400" height="40" fill="#040907" stroke="#1d252b" />
          <text x="260" y="200" textAnchor="middle" fill="#b0b8bd" fontSize="11" fontFamily="ui-monospace">
            p-type substrate
          </text>
  
          {/* source */}
          <rect x="90" y="120" width="80" height="30" fill="#082427" stroke="#3bcfd7" />
          <text x="130" y="112" textAnchor="middle" fill="#b6bfc4" fontSize="12">Source</text>
  
          {/* drain */}
          <rect x="350" y="120" width="80" height="30" fill="#082427" stroke="#3bcfd7" />
          <text x="390" y="112" textAnchor="middle" fill="#b6bfc4" fontSize="12">Drain</text>
  
          {/* oxide + gate */}
          <rect x="180" y="115" width="160" height="8" fill="#2b3a45" />
          <rect x="200" y="80" width="120" height="30" fill={on ? '#00261a' : '#1b2429'} stroke={on ? '#00ffb0' : '#1a4434'} />
          <text x="260" y="70" textAnchor="middle" fill="#b6bfc4" fontSize="12">Gate</text>
  
          {/* channel */}
          <rect
            x="180"
            y="128"
            width="160"
            height="4"
            fill={on ? '#00ffb0' : '#2b3a45'}
            opacity={on ? 1 : 0.3}
          />
  
          {/* electrons */}
          {on &&
            [0, 1, 2, 3, 4, 5].map((i) => (
              <circle key={i} r="3" fill="#00ffb0">
                <animate
                  attributeName="cx"
                  from="170"
                  to="360"
                  dur={`${1.2 + i * 0.1}s`}
                  begin={`${i * 0.15}s`}
                  repeatCount="indefinite"
                />
                <animate attributeName="cy" values="130;131;129;130" dur="0.4s" repeatCount="indefinite" />
              </circle>
            ))}
  
          {/* labels */}
          {/* nMOS: Source는 GND, Drain은 V+ 쪽. 전자는 Source → Drain */}
          <text x="20" y="135" fill="#b0b8bd" fontSize="11">GND</text>
          <text x="480" y="135" fill="#b0b8bd" fontSize="11">V+</text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 6 }}>
        <span className="chip">state</span>
        <span className="mono" style={{ color: on ? 'var(--accent)' : 'var(--text-mute)' }}>
          {on ? 'CONDUCTING · 스위치 ON' : 'INSULATING · 스위치 OFF'}
        </span>
      </div>
    </div>
  )
}

type ScaleItem = { name: string; nm: number; color: string; note: string }

const scaleItems: ScaleItem[] = [
  { name: '트랜지스터 게이트 (3nm급 노드의 실제 길이)', nm: 15, color: '#00ffb0', note: '3nm급 노드' },
  { name: '실리콘 원자 지름', nm: 0.22, color: '#b8b2fc', note: '원자 하나' },
  { name: 'DNA 두께', nm: 2, color: '#bbaffd', note: '유전자' },
  { name: '리보솜', nm: 25, color: '#00ffb0', note: '단백질 합성' },
  { name: '코로나 바이러스', nm: 100, color: '#f2af55', note: '~100 nm' },
  { name: '박테리아 (E. coli)', nm: 2_000, color: '#fda581', note: '2 μm' },
  { name: '적혈구', nm: 7_000, color: '#ff9fa9', note: '7 μm' },
  { name: '머리카락 지름', nm: 70_000, color: '#b9c1c6', note: '70 μm' },
]

function ScaleComparison() {
  const min = Math.log10(0.1)
  const max = Math.log10(100_000)
  const toPct = (nm: number) => ((Math.log10(nm) - min) / (max - min)) * 100

  const format = (nm: number) => {
    if (nm < 1) return `${nm} nm`
    if (nm < 1000) return `${nm} nm`
    return `${(nm / 1000).toLocaleString()} μm`
  }

  return (
    <div className="card padded">
      <div className="mono dim" style={{ fontSize: 11, marginBottom: 12 }}>
        LOG SCALE · 0.1 nm ~ 100 μm
      </div>

      <div style={{ position: 'relative', height: 22, marginBottom: 22 }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #050a08, #040907)', borderRadius: 6, border: '1px solid var(--border)' }} />
        {[0.1, 1, 10, 100, 1000, 10_000, 100_000].map((tick) => (
          <div
            key={tick}
            style={{
              position: 'absolute',
              left: `${toPct(tick)}%`,
              top: 0,
              bottom: 0,
              width: 1,
              background: '#1b2429',
            }}
          >
            <div
              className="mono mute"
              style={{
                position: 'absolute',
                top: 26,
                transform: 'translateX(-50%)',
                fontSize: 11,
                whiteSpace: 'nowrap',
              }}
            >
              {format(tick)}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 24 }}>
        {scaleItems.map((it) => {
          const pct = toPct(it.nm)
          return (
            <div key={it.name} className="scale-row">
              <div className="scale-row-name">{it.name}</div>
              <div style={{ position: 'relative', height: 12 }}>
                <div style={{ position: 'absolute', inset: 0, background: '#040907', border: '1px solid var(--border)', borderRadius: 4 }} />
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${it.color}22, ${it.color}88)`,
                    borderRadius: 4,
                    borderRight: `2px solid ${it.color}`,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: `${pct}%`,
                    top: -3,
                    bottom: -3,
                    width: 2,
                    background: it.color,
                    boxShadow: `0 0 6px ${it.color}`,
                    borderRadius: 2,
                  }}
                />
              </div>
              <div className="mono scale-row-value" style={{ color: it.color }}>
                {format(it.nm)}
              </div>
            </div>
          )
        })}
      </div>

      <div className="callout" style={{ marginTop: 20 }}>
        머리카락 지름(70 μm)은 게이트 길이(15 nm)의 <b>약 4,700배</b>입니다. 실제로는 게이트 사이에 간격이 필요해
        그만큼 촘촘히 놓이지는 않지만, H100 다이 한 장(약 814 mm², 4nm급 공정)에는 <b>~800억 개</b>가 새겨져 있습니다.
        이 밀도가 곧 병렬 곱셈 처리량입니다.
      </div>
    </div>
  )
}
