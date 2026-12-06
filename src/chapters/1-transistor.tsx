import { LabShortcut } from '../components/LabShortcut'
import { useState } from 'react'
import { AdvancedSection } from '../components/AdvancedSection'
import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { PracticeFigure } from '../viz/PracticeFigures'

export function TransistorChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="01 · 하드웨어"
        title="트랜지스터: 세상에서 가장 작은 스위치"
        lead="AI의 모든 계산은 결국 이 작은 스위치가 켜지고 꺼진 결과입니다. 트랜지스터는 수도꼭지와 닮았습니다. 손잡이(게이트)에 전압을 걸면 입구(소스)에서 출구(드레인)로 전기가 흐르고, 전압을 빼면 막힙니다."
      />

      <LabShortcut anchor="transistor-mosfet" label="직접 살펴보기" />

      <LearningObjectives items={[
        '트랜지스터가 게이트 전압으로 소스와 드레인 사이를 여닫는 "전기 스위치"임을 설명한다.',
        '스위치의 켜짐/꺼짐이 어떻게 0과 1(전압)의 물리적 기반이 되는지 말할 수 있다.',
        '"3nm"가 공정 세대의 이름일 뿐 실제 게이트 길이가 아니라는 사실을 안다.',
        '트랜지스터 수가 많고 스위칭이 빠를수록 왜 "곱셈을 더 많이 할 수 있다"로 이어지는지 감각을 갖는다.',
      ]} />

      <ChapterTerms ids={['transistor', 'transistor-gate', 'transistor-channel', 'clock', 'mac']} />

      <section id="transistor-mosfet" className="section">
        <h2>MOSFET 한 개</h2>
        <p>
          현대 칩은 <b>MOSFET</b>(금속-산화막-반도체 전계효과 트랜지스터)이라는 스위치를
          수백억 개 붙여 놓은 것입니다. <Term id="transistor-gate">게이트</Term>(Gate)에 전압을 걸면
          소스(Source)와 드레인(Drain) 사이에 전기가 지나가는 길, 곧 <Term id="transistor-channel">채널</Term>이
          생겨 전기가 통합니다. 전압을 빼면 채널이 사라져 흐르지 않습니다. 지금은 <b>켜짐/꺼짐이 1/0의 재료</b>라고만
          기억해 두세요. 정확히는 논리값 0과 1이 스위치 상태 자체가 아니라 <b>스위치들이 만들어 낸 출력 전압</b>인데,
          그 이야기는 다음 장에서 이어집니다.
        </p>
        <p className="dim" style={{ fontSize: 13 }}>
          여기서 말하는 게이트는 트랜지스터의 손잡이 부분입니다. 다음 장의 <b>논리 게이트</b>는 트랜지스터 여러 개로
          만든 회로로, 이름만 같습니다.
        </p>
        <div className="callout">
          <b>먼저 예측해 보세요.</b> 그림의 드레인 쪽에는 늘 전압(V+)이 걸려 있습니다. 게이트에 전압을 걸지 않으면
          전기가 흐를까요? 답을 정한 뒤 아래 버튼으로 게이트 전압을 켰다 꺼 보세요.
        </div>
        <TransistorDemo />
        <div className="callout">
          드레인에 전압이 있어도 게이트에 전압이 없으면 채널이 없어 전기가 흐르지 않습니다. 흐를지 말지는{' '}
          <b>게이트 전압 하나가 정합니다</b>. 이것이 "전압으로 켜고 끄는 스위치"라는 뜻입니다.
        </div>
        <p className="dim" style={{ fontSize: 13 }}>
          그림은 원리를 보이기 위한 평면형 단면입니다. 요즘 공정의 트랜지스터는 채널을 지느러미처럼 세우거나(FinFET)
          게이트로 사방을 감싼(GAA) 입체 구조지만, "게이트 전압으로 채널을 여닫는다"는 원리는 같습니다.
        </p>
      </section>

      <AdvancedSection
        id="transistor-direction"
        title="전자는 어느 쪽으로 움직이나"
        summary="그림 속 초록 점(전자)의 이동 방향과 회로도의 전류 방향이 반대인 이유"
      >
        <p>
          데모는 p형 기판 위의 <b>nMOS</b>이고 초록 점은 <b>전자</b>입니다. 전자는 음전하라 GND 쪽 소스에서 V+ 쪽
          드레인으로 끌려갑니다. 회로도에서 말하는 관습적 <b>전류(양전하 기준)</b>는 그 반대인 드레인→소스
          방향입니다. pMOS에서는 전하를 옮기는 주인공이 정공(전자가 빠진 자리)이라 방향이 뒤집힙니다.
        </p>
      </AdvancedSection>

      <section id="transistor-scale" className="section">
        <h2>얼마나 작은가</h2>
        <p>
          흔히 "3nm 공정"이라고 부르지만, 3nm는 <b>공정 세대의 이름</b>일 뿐 실제 길이가 아닙니다. 이름과 실제
          크기는 오래전에 갈라졌고, 3nm급 공정의 실제 게이트 길이는 <b>15nm 안팎</b>(대체로 10~20nm대)입니다.
          2nm급처럼 이름은 계속 작아지지만 사정은 같습니다.
        </p>
        <p>
          그래도 트랜지스터 게이트 하나는 <b>바이러스보다 작고, 실리콘 원자 약 70개를 나란히 놓은 길이</b>입니다.
          아래 그래프는 눈금 한 칸마다 크기가 10배씩 커지는 로그 눈금으로, 익숙한 것들과 비교합니다.
        </p>
        <ScaleComparison />
      </section>

      <section id="transistor-speed" className="section">
        <h2>빠르기와 전력</h2>
        <div className="grid-2">
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11, letterSpacing: '0.14em' }}>스위칭 속도</div>
            <div style={{ fontSize: 22, fontWeight: 600, margin: '6px 0' }}>~10<sup>11</sup> Hz</div>
            <div className="dim" style={{ fontSize: 13 }}>
              트랜지스터는 1초에 약 1,000억 번 켜지고 꺼질 수 있습니다(논리 게이트 한 단이 출력을 바꾸는 데 약
              10피코초). 그런데도 실제 <Term id="clock">클럭</Term>이 GHz 수준인 것은 한 박자 안에 논리 게이트
              수십 단이 차례로 바뀌어야 하고, 여기에 배선 지연과 발열·전력 제약이 겹치기 때문입니다.
            </div>
          </div>
          <div className="card">
            <div className="mono dim" style={{ fontSize: 11, letterSpacing: '0.14em' }}>한 번 바뀔 때 드는 에너지</div>
            <div style={{ fontSize: 22, fontWeight: 600, margin: '6px 0' }}>E ≈ C·V²</div>
            <div className="dim" style={{ fontSize: 13 }}>
              스위칭 한 번은 아주 작은 축전기를 충·방전하는 일이라 에너지가 C(축전기 용량)·V²(전압의 제곱)에
              비례합니다. 한 번은 극히 작지만 수백억 개가 초당 수십억 번까지 바뀌므로, 칩 전체로는 수백 W(H100 최대 약
              700 W)가 됩니다.
            </div>
          </div>
        </div>
      </section>

      <section id="transistor-ai" className="section">
        <h2>왜 이게 AI와 관계 있는가</h2>
        <p>
          AI가 하는 계산의 대부분은 <b>두 수를 곱해서 지금까지의 합에 더하는 일</b>입니다. 이것을{' '}
          <Term id="mac">곱셈-누산</Term>(MAC)이라고 부릅니다. 8B 모델은 다음 단어 하나를 만들 때마다 이 계산을{' '}
          <b>약 80억 번</b> 합니다.
        </p>
        <p>
          곱셈과 덧셈을 하는 회로도 결국 트랜지스터로 만듭니다(어떻게 만드는지는 다음 장에서 봅니다). 그래서{' '}
          <b>트랜지스터가 작을수록 한 칩에 이런 회로를 더 많이 넣고, 빠를수록 같은 시간에 더 많이 돌릴 수 있습니다.</b>
        </p>
        <p>
          다만 계산 회로가 아무리 많아도 숫자를 제때 가져오지 못하면 회로가 놉니다. 실제 LLM에서는 이 "가져오는
          속도"가 더 자주 발목을 잡는데, 그 이야기는 <a href="#memory">메모리 계층</a> 장에서 이어집니다.
        </p>
        <PracticeFigure id="mac-chip" />
      </section>

      <Quiz
        chapterId="transistor"
        questions={[
          {
            q: '실습의 트랜지스터(nMOS)는 어떤 조건에서 소스와 드레인 사이에 전기가 흐르는가?',
            options: [
              '게이트 전압이 낮아(0) 채널이 사라졌을 때',
              '게이트 전압이 높아(1) 채널이 생겼을 때',
              '게이트 전압과 무관하게 드레인 전압만 높을 때',
              '게이트를 소스와 같은 전압에 묶어 뒀을 때',
            ],
            answer: 1,
            explain: '게이트에 충분한 양전압이 걸리면 채널이 생겨 전기가 흐릅니다. 게이트가 소스와 같은 전압이면 채널이 없어서 드레인 전압이 높아도 흐르지 않아요. 이 켜짐/꺼짐이 논리 1/0을 만드는 재료입니다.',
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
            explain: '공정 세대의 이름과 실제 크기는 오래전에 갈라졌어요. 게이트 길이도, 배선 간격도 3nm가 아닙니다. 3nm급 공정의 실제 게이트 길이는 15nm 안팎입니다.',
            review: { label: '얼마나 작은가', href: 'transistor-scale' },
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
            explain: '핵심은 같은 면적에 넣을 수 있는 곱셈-누산(MAC) 회로의 수입니다. 회로가 많고 빨리 바뀔수록 같은 시간에 더 많은 곱셈을 해서, AI가 배우고 답하는 속도가 빨라져요. 작아져도 에너지는 0이 아니고, 클럭은 논리 게이트 수십 단과 발열 때문에 GHz 수준에 머뭅니다.',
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
          <div style={{ fontSize: 15, fontWeight: 600 }}>트랜지스터 스위치</div>
          <div className="dim" style={{ fontSize: 13 }}>
            게이트에 전압을 걸면 소스와 드레인 사이에 채널이 열립니다.
          </div>
        </div>
        <button className={on ? 'primary' : ''} aria-pressed={on} onClick={() => setGate((g) => !g)}>
          게이트 전압 {on ? '켬 (1)' : '끔 (0)'}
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
            실리콘 기판 (p형)
          </text>

          {/* source */}
          <rect x="90" y="120" width="80" height="30" fill="#082427" stroke="#3bcfd7" />
          <text x="130" y="112" textAnchor="middle" fill="#b6bfc4" fontSize="12">소스</text>

          {/* drain */}
          <rect x="350" y="120" width="80" height="30" fill="#082427" stroke="#3bcfd7" />
          <text x="390" y="112" textAnchor="middle" fill="#b6bfc4" fontSize="12">드레인</text>

          {/* oxide + gate */}
          <rect x="180" y="115" width="160" height="8" fill="#2b3a45" />
          <rect x="200" y="80" width="120" height="30" fill={on ? '#00261a' : '#1b2429'} stroke={on ? '#00ffb0' : '#1a4434'} />
          <text x="260" y="70" textAnchor="middle" fill="#b6bfc4" fontSize="12">게이트</text>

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
          {/* nMOS: 소스는 GND, 드레인은 V+ 쪽. 전자는 소스 → 드레인 */}
          <text x="20" y="135" fill="#b0b8bd" fontSize="11">GND</text>
          <text x="480" y="135" fill="#b0b8bd" fontSize="11">V+</text>
        </svg>
      </div>

      <div className="hstack" style={{ marginTop: 6 }}>
        <span className="chip">상태</span>
        <span className="mono" style={{ color: on ? 'var(--accent)' : 'var(--text-mute)' }}>
          {on ? '전기가 흐름 · 스위치 켜짐' : '막힘 · 스위치 꺼짐'}
        </span>
      </div>
    </div>
  )
}

type ScaleItem = { name: string; nm: number; color: string; note: string }

const scaleItems: ScaleItem[] = [
  { name: '트랜지스터 게이트 (3nm급 공정의 실제 길이)', nm: 15, color: '#00ffb0', note: '3nm급 공정' },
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
        로그 눈금 · 한 칸마다 10배 · 0.1 nm ~ 100 μm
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
        그만큼 촘촘히 놓이지는 않지만, H100 칩 한 장(다이 면적 약 814 mm², 4nm급 공정)에는 트랜지스터가{' '}
        <b>약 800억 개</b> 새겨져 있습니다. 이 밀도가 곧 한꺼번에 할 수 있는 곱셈의 양입니다.
      </div>
    </div>
  )
}
