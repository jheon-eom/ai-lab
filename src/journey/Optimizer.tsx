import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { fmt } from './backpropData'
import { methods, optimizerFile, trials } from './optimizerData'
import {
  OptimizationPractice,
  OptimizationRecord,
  type PracticeProps,
  type OptimizationState,
} from './OptimizationPractice'
import './backprop.css'
import './optimizer.css'

type Props = PracticeProps & { stage: number; screen?: 'first' | 'cause' | OptimizationState['stage'] }

function Editor({ row }: { row: Parameters<typeof optimizerFile>[0] }) {
  const [selected, inspect] = useState<number | null>(null)
  const file = optimizerFile(row)
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        <button aria-pressed="true" onClick={() => inspect(null)}>
          {file.name}
          <span className="j-role">{file.role}</span>
        </button>
      </aside>
      <section className="j-editor">
        <SourceFile file={file} selected={selected} inspect={inspect} highlighted={[8, 9]} />
        <section className="j-shell">
          <small>터미널 출력 예시 · {row.t}회</small>
          <code>$ python optimizer.py</code>
          <div className="j-output" role="status">
            {Number(fmt(row.after.weight))}
          </div>
        </section>
      </section>
    </div>
  )
}

function Chart({ plan }: { plan: number }) {
  const r = trials[plan]
  return (
    <article>
      <h2>{r.label}</h2>
      <div className="opt-line">
        <span>회차</span>
        <span>학습</span>
        <span>검증</span>
      </div>
      {[r.rows[0].before, ...r.rows.map((x) => x.after)].map((point, i) => (
        <div key={i} className="opt-line">
          <span>{i === 0 ? '시작' : i + '회'}</span>
          <span>{fmt(point.loss)}</span>
          <span>
            {fmt(point.valid)}
            <i style={{ width: (point.valid / 3.5) * 100 + '%' }} />
          </span>
        </div>
      ))}
      <p>최대 상승 {fmt(r.jump)}비트</p>
      <strong>
        {r.pass
          ? '두 조건 통과'
          : r.last > 1.1 && r.jump > 0.3
            ? '최종값과 상승 폭 초과'
            : r.last > 1.1
              ? '최종값 초과'
              : '상승 폭 초과'}
      </strong>
    </article>
  )
}
export default function Optimizer(props: Props) {
  const { state, stage, update, screen } = props
  if (screen) return <OptimizationPractice key={screen} {...props} />
  const { rate = 0.2, round = 0 } = state
  const adam = stage === 1 || (stage === 2 && (state.adam ?? true))
  const start = rate === 1 ? 2 : 0
  const row = trials[start + Number(adam)].rows[round]
  const { before, after, g, t, m, v, mean, square, direction, change } = row
  return (
    <>
      {stage === 0 && (
        <section className="j-surface">
          <small>개발자　/　경사하강법</small>
          <h2>한 번 움직인 뒤에는 기울기도 바뀝니다</h2>
          <p>
            ‘오늘 나는’ 다음에 사과와 바나나가 한 번씩 나오는 두 메모를 함께 씁니다. 가중치 0.5에서 시작해
            매번 새 기울기를 구하세요. 학습률을 바꾸면 처음부터 같은 횟수까지 다시 계산합니다.
          </p>
        </section>
      )}
      <div className="j-choices" role="group" aria-label="학습률">
        {[0.2, 1].map((n) => (
          <button key={n} aria-pressed={rate === n} onClick={() => update({ rate: n })}>
            학습률 {n}
          </button>
        ))}
      </div>
      {stage === 2 && (
        <div className="j-choices" role="group" aria-label="갱신 규칙">
          {methods.map((name, i) => (
            <button
              key={name}
              aria-pressed={adam === Boolean(i)}
              onClick={() => update({ adam: Boolean(i) })}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {stage < 3 && (
        <div className="j-choices" role="group" aria-label="갱신 회차">
          {trials[0].rows.map((r, i) => (
            <button key={i} aria-pressed={round === i} onClick={() => update({ round: i })}>
              {r.t}회
            </button>
          ))}
        </div>
      )}
      {stage < 2 && (
        <section className="j-surface bp-review" aria-live="polite">
          <small>
            {methods[Number(adam)]} · {t}회 갱신
          </small>
          <h2>
            가중치 {fmt(before.weight)} → {fmt(after.weight)}
          </h2>
          <div className="bp-row">
            현재 기울기 g<strong>{fmt(g)}</strong>
          </div>
          {adam && (
            <>
              <div className="bp-row">
                방향을 기억하는 평균 m{' '}
                <b>
                  {fmt(row.oldM)} → {fmt(m)}
                </b>
              </div>
              <div className="bp-row">
                크기를 기억하는 제곱 평균 v{' '}
                <b>
                  {row.oldV.toFixed(6)} → {v.toFixed(6)}
                </b>
              </div>
              <div className="bp-row">
                초기값 0의 영향 보정{' '}
                <b>
                  m̂ {fmt(mean)} · v̂ {fmt(square)}
                </b>
              </div>
              <div className="bp-row">
                보정 평균 ÷ (√보정 제곱 평균 + ε)<strong>{fmt(direction)}</strong>
              </div>
              <p>
                {direction * g < 0
                  ? '현재 기울기와 평균의 부호가 다릅니다. 이전 방향의 영향으로 이번에도 같은 쪽으로 움직입니다.'
                  : t === 1
                    ? '첫 회에는 보정한 두 평균이 g와 g²입니다. 이동 거리는 거의 학습률과 같습니다.'
                    : '지금까지의 기울기를 반영해 이동 크기를 조절합니다.'}
              </p>
            </>
          )}
          <div className="bp-row">
            이동량{' '}
            <b>
              −{rate} × ({fmt(direction)}) ≈ {fmt(change)}
            </b>
          </div>
          <div className="j-output">
            학습 손실 {fmt(before.loss)} → {fmt(after.loss)}비트 ·{' '}
            {after.loss > before.loss ? '증가' : '감소'}
          </div>
          <p>
            {adam
              ? '학습률 0.2의 4회에서 현재 기울기와 이동량의 부호를 비교해 보세요.'
              : '학습률 1로 1회와 2회를 번갈아 보세요. 가중치가 좋은 지점을 지나 반대쪽으로 크게 움직입니다.'}
          </p>
        </section>
      )}
      {stage === 2 && <Editor row={row} />}
      {stage === 3 && (
        <section className="j-surface bp-review">
          <p>
            학습 두 건과 별도 검증 네 건의 평균 손실입니다. 검증 막대는 모두 0~3.5비트이고 짧을수록 좋습니다.
            시작값부터 직전 회차와 비교합니다.
          </p>
          <small>교육용 기준 · 최종 검증 1.1비트 이하 · 최대 상승 0.3비트 이하</small>
          <div className="bp-compare" aria-live="polite">
            <Chart plan={start} />
            <Chart plan={start + 1} />
          </div>
          <p>
            {rate === 1
              ? 'Adam도 두 번째 이후에는 검증 손실이 커집니다. 가장 좋았던 한 회만 고르면 네 번 뒤의 실패를 놓칩니다.'
              : '네 번째 Adam은 학습 손실이 올라도 검증 손실은 내립니다. 학습 메모 중 사과는 절반이고 검증 메모에서는 네 건 중 세 건입니다.'}
          </p>
          <small>
            갱신 횟수만 같습니다. Adam은 평균 두 개를 더 저장하고 계산하므로 시간과 비용까지 같다고 볼 수
            없습니다.
          </small>
        </section>
      )}
      <OptimizationRecord {...props} />
    </>
  )
}
