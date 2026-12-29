import { useState } from 'react'
import { LogPractice, LogRecord, type LogProps, type LogState } from './LogPractice'
import { fmtState as f, memo, rnnFile, positions, signs, type Run } from './rnnData'
import { SourceFile } from './SourceFile'
import './backprop.css'
import './rnn.css'

type Props = LogProps & { stage: number; screen?: 'first' | 'cause' | LogState['stage'] }
function Editor({ run, index }: { run: Run; index: number }) {
  const [selected, inspect] = useState<number | null>(null)
  const file = rnnFile(run, index)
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
        <SourceFile file={file} selected={selected} inspect={inspect} highlighted={[5, 6, 7]} />
        <section className="j-shell">
          <small>터미널 출력 예시 · 마지막 토큰까지 처리</small>
          <code>$ python rnn.py</code>
          <div className="j-output" role="status">
            {run.output}
          </div>
          <p>
            최종 상태 {f(run.last)} ·{' '}
            {run.output === run.target
              ? '정답과 일치'
              : run.reset
                ? '7행에서 이전 상태를 쓰지 않습니다.'
                : '기억이 약해져 제안을 보류했습니다.'}
          </p>
        </section>
      </section>
    </div>
  )
}
function Comparison({ run }: { run: Run }) {
  return (
    <article>
      <strong>
        {positions[Number(run.near)]} · {run.reset ? '전달 끊김' : '정상 전달'}
      </strong>
      <h2>
        {run.output} · 최종 {f(run.last)}
      </h2>
      <p>{run.tokens.join(' ')}</p>
      <div className="rn-chart" aria-label="토큰별 상태">
        {run.rows.map((r, i) => (
          <div key={i} className="rn-row">
            <small>{run.tokens[i]}</small>
            <div className="rn-axis">
              <i style={{ left: (1 + Math.min(0, r.h)) * 50 + '%', width: Math.abs(r.h) * 50 + '%' }} />
            </div>
            <b>{f(r.h)}</b>
          </div>
        ))}
      </div>
      <p>
        정답 {run.target} · {run.output === run.target ? '일치' : '제안 못 함'}
      </p>
    </article>
  )
}
export default function Rnn(props: Props) {
  const { state, stage, screen, update } = props
  if (screen) return <LogPractice key={screen} {...props} />
  const { negative = false, near = false, broken = false, index = 0 } = state
  const run = memo(negative, near, stage !== 0 && broken)
  const row = run.rows[index]
  const switches = (label: string, items: string[], value: boolean, change: (value: boolean) => void) => (
    <div className="j-choices" role="group" aria-label={label}>
      {items.map((text, i) => (
        <button key={text} aria-pressed={value === Boolean(i)} onClick={() => change(Boolean(i))}>
          {text}
        </button>
      ))}
    </div>
  )
  return (
    <>
      {stage === 0 && (
        <section className="j-surface bp-review">
          <small>개발자　/　결재 메모</small>
          <h2>마지막 두 단어가 같아도 정답은 다릅니다</h2>
          <p>
            앞 실습의 결재 문구를 메모장에 넣었습니다. 증빙이 있으면 승인, 없으면 거절입니다. 증빙 여부를 한
            토큰으로 줄였습니다. 두 메모를 바꿔 가며 기존 추천기가 읽는 범위를 확인하세요.
          </p>
        </section>
      )}
      {switches('증빙 여부', signs, negative, (value) => update({ negative: value }))}
      {stage < 3 &&
        switches('단서 위치', positions, near, (value) => update({ near: value, index: value ? 5 : 0 }))}
      {stage !== 0 &&
        switches('상태 전달', ['이전 상태 연결', '이전 상태 제거'], broken, (value) =>
          update({ broken: value }),
        )}
      {stage === 0 && (
        <section className="j-surface bp-review" aria-live="polite">
          <small>기존 입력 범위 · 마지막 두 토큰</small>
          <h2>
            {run.tokens.slice(0, -2).join(' ')} <strong>처리 결과는</strong> ___
          </h2>
          <div className="bp-row">
            모델이 보는 입력 <b>처리 결과는</b>
          </div>
          <div className="bp-row">
            원문에서 확인한 정답 <b>{run.target}</b>
          </div>
          <p>
            두 토큰만으로는 증빙 여부를 구별할 수 없습니다. 다음 단계에서 첫 단어부터 한 번에 하나씩 읽고,
            앞에서 본 내용을 숫자 하나로 넘깁니다.
          </p>
        </section>
      )}
      {(stage === 1 || stage === 2) && (
        <section className="j-surface bp-review">
          <small>
            토큰을 선택하세요 · {index + 1} / {run.tokens.length}
          </small>
          <div className="rn-tokens" role="group" aria-label="현재 토큰">
            {run.tokens.map((token, i) => (
              <button key={i} aria-pressed={index === i} onClick={() => update({ index: i })}>
                <small>
                  {i + 1} · x = {run.values[i]}
                </small>
                {token}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <h2>
              {run.tokens[index]} · 상태 {f(row.previous)} → {f(row.h)}
            </h2>
            <div className="bp-row">
              이전 상태에서 전달{' '}
              <b>{broken ? '연결 제거 → 0' : '0.7 × (' + f(row.previous) + ') ≈ ' + f(row.carry)}</b>
            </div>
            <div className="bp-row">
              새 상태{' '}
              <strong>
                tanh({f(row.carry)} + ({row.x})) ≈ {f(row.h)}
              </strong>
            </div>
            {stage === 1 && (
              <p>
                {row.x !== 0
                  ? '증빙을 읽었습니다. 다음 토큰으로 넘길 때 이 값이 얼마나 남는지 보세요.'
                  : broken
                    ? '현재 입력이 0이고 이전 상태도 전달하지 않아 기억이 0입니다.'
                    : row.previous === 0
                      ? '아직 증빙을 읽지 않았습니다.'
                      : '현재 입력은 0이어도 앞에서 본 증빙의 영향이 남아 있습니다.'}
              </p>
            )}
            {index === run.rows.length - 1 && (
              <div className="j-output">
                최종 제안 · {run.output}　/　정답 {run.target}
              </div>
            )}
          </div>
          <div className="j-controls">
            <button disabled={index === 0} onClick={() => update({ index: index - 1 })}>
              이전 토큰
            </button>
            <button disabled={index === run.rows.length - 1} onClick={() => update({ index: index + 1 })}>
              다음 토큰
            </button>
          </div>
        </section>
      )}
      {stage === 2 && <Editor run={run} index={index} />}
      {stage === 3 && (
        <section className="j-surface bp-review">
          <p>
            같은 여덟 토큰에서 증빙 위치만 옮겼습니다. 가운데가 0이고 왼쪽은 음수, 오른쪽은 양수입니다. 마지막
            상태가 0.2 이상이면 승인, −0.2 이하이면 거절, 그 사이는 보류합니다.
          </p>
          <div className="bp-compare" aria-live="polite">
            <Comparison run={memo(negative, false, broken)} />
            <Comparison run={memo(negative, true, broken)} />
          </div>
          <div className="j-output">
            {broken
              ? '전달을 끊으면 두 위치 모두 보류합니다. 이전 상태를 다시 연결해 보세요.'
              : '단서 뒤에 일곱 토큰이 오면 보류하고 두 토큰만 오면 정답을 제안합니다.'}
          </div>
          <p>
            실제 기록의 순서를 바꾸면 의미가 달라질 수 있습니다. 로그에 재도전할 때는 시간 순서를 유지하고
            불필요한 행만 빼세요.
          </p>
        </section>
      )}
      <LogRecord {...props} />
    </>
  )
}
