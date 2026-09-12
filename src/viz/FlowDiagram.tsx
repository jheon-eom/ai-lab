/**
 * "문장 → 토큰과 숫자 표현 → 가중치를 사용하는 여러 층의 계산 → 다음 토큰 후보 점수 → 확률 → 선택"
 * 전체 흐름을 크게 보여주는 SVG. 모바일 폭에서도 읽히도록 6개 스테이지를 세로로도, 가로로도 정렬 가능하게
 * 두 가지 레이아웃을 CSS로 전환한다. 색만으로 강조/부호를 표현하지 않는다.
 */

const STAGES = [
  { n: '01', title: '문장', desc: '사람이 입력한 자연어' },
  { n: '02', title: '토큰', desc: '작은 조각으로 자른 뒤 각 조각을 정수로 바꿈' },
  { n: '03', title: '숫자 표현 (임베딩)', desc: '정수 → 여러 개의 실수로 된 벡터' },
  { n: '04', title: '여러 층의 계산', desc: '가중치를 곱해 더하고 비선형을 씌우는 층을 여러 번 반복', highlight: true },
  { n: '05', title: '다음 토큰 후보 점수', desc: '어휘 전체에 대한 실수 점수 (로짓)' },
  { n: '06', title: '확률과 선택', desc: 'softmax로 합이 1인 확률로 바꾸고 그중 하나를 고름' },
]

export function FlowDiagram() {
  return (
    <div className="flow-diagram" role="group" aria-label="문장에서 다음 토큰 선택까지의 흐름">
      <div className="flow-diagram-track">
        {STAGES.map((s, i) => (
          <div
            key={s.n}
            className={`flow-stage ${s.highlight ? 'flow-stage-hot' : ''}`}
            aria-current={s.highlight ? 'step' : undefined}
          >
            <div className="flow-stage-head">
              <span className="mono flow-stage-idx">{s.n}</span>
              <span className="flow-stage-title">{s.title}</span>
              {s.highlight && (
                <span className="flow-stage-badge">
                  <span aria-hidden="true">◆</span>
                  가중치 위치
                </span>
              )}
            </div>
            <div className="flow-stage-desc">{s.desc}</div>
            {i < STAGES.length - 1 && (
              <span className="flow-stage-arrow" aria-hidden="true">
                ↓
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="flow-diagram-note">
        <b>가중치</b>는 04단계 "여러 층의 계산" 안에 자리 잡습니다. 값이 하나 바뀌면 그 층의 출력이 조금
        달라지고, 이 변화가 이어지는 층을 지나며 결국 05단계의 후보 점수, 06단계의 확률을 함께
        바꿉니다. 04단계 안에는 실제로 수억~수십억 개의 가중치가 함께 관여합니다.
      </div>
    </div>
  )
}
