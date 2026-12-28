import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { defaults, forward, mlpFile, pairs, variants, vector } from './mlpData'
import { DispatchPractice, DispatchRecord, type DispatchProps, type DispatchState } from './DispatchPractice'
import './mlp.css'

type Props = DispatchProps & {
  stage: number
  steps: StepState
  screen?: 'first' | 'cause' | DispatchState['stage']
}

function Editor({ index, active, steps }: { index: number; active: boolean; steps: StepState }) {
  const [selected, inspect] = useState<number | null>(null)
  const m = forward(index, active ? 2 : 1)
  const file = mlpFile(index, active)
  const frames = [
    { title: '입력과 두 가중치 행', lines: [1, 2, 3], out: 'x = ' + vector([m.a, m.b]) },
    { title: '두 방향의 차이', lines: [4], out: 'z = ' + vector(m.raw) },
    { title: active ? '음수만 0으로' : '두 값 그대로 전달', lines: [5], out: 'h = ' + vector(m.hidden) },
    { title: '추천 단어 선택', lines: [6, 7, 8], out: m.output },
  ]
  const { frame, controls } = useSteps(steps, frames.length, '코드')
  const current = frames[frame]
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        <button aria-pressed="true" onClick={() => inspect(null)}>
          mlp.py<span className="j-role">{file.role}</span>
        </button>
      </aside>
      <section className="j-editor">
        <SourceFile file={file} selected={selected} inspect={inspect} highlighted={current.lines} />
        <section className="j-shell">
          <small>{frame === 3 ? '터미널 출력 예시' : '중간값 해설'}</small>
          <code>$ python mlp.py</code>
          <div className="j-output" aria-live="polite">
            {current.out}
          </div>
          {controls}
        </section>
      </section>
      <section className="j-preview">
        <small>실행 과정　/　{frame + 1} of 4</small>
        <h2>{current.title}</h2>
        <p>{m.memo}</p>
        <p>5행에서 음수를 남길지 정합니다. 같은 입력에서 버전을 바꾸고 최종 점수를 비교하세요.</p>
        {frame === 3 && (
          <div className="j-paper">
            <small>출력 점수 {m.score}</small>
            <div>
              {m.a ? '오늘' : '어제'} 나는 <b>{m.output}</b>
            </div>
            <small>
              목표 {m.expected} · {m.pass ? '통과' : '수정 필요'}
            </small>
          </div>
        )}
      </section>
    </div>
  )
}

function Lab({ state, update, stage, steps }: Props) {
  const { index = 1, weights = defaults, active = false } = state
  const mode = stage === 0 ? 0 : active ? 2 : 1
  const m = forward(index, mode, weights)
  const rows = pairs.map((_, i) => forward(i, mode, weights))
  const hits = rows.filter((r) => r.pass).length
  const toggle = (
    <div className="j-choices" role="group" aria-label="활성화 버전">
      {[false, true].map((on) => (
        <button key={String(on)} aria-pressed={on === active} onClick={() => update({ active: on })}>
          {on ? 'ReLU 적용' : '활성화 생략'}
        </button>
      ))}
    </div>
  )
  const inputs = (
    <div className="j-choices" role="group" aria-label="메모 입력">
      {rows.map((r, i) => (
        <button key={i} aria-pressed={i === index} onClick={() => update({ index: i })}>
          {r.memo}
        </button>
      ))}
    </div>
  )
  if (stage === 2)
    return (
      <>
        {inputs}
        {toggle}
        <Editor index={index} active={active} steps={steps} />
      </>
    )
  if (stage === 3)
    return (
      <section className="j-surface">
        <h2>같은 네 입력에서 어떤 계산이 통과할까요?</h2>
        <p>
          ‘오늘’과 ‘직전 사과’ 중 하나만 참이면 귤, 나머지는 사과가 목표입니다. 첫 열은 직접 조절한
          뉴런입니다. 뒤 두 열은 같은 가중치에서 ReLU만 바꿉니다.
        </p>
        <div className="ml-grid">
          {variants.map((name, v) => {
            const results = pairs.map((_, i) => forward(i, v, weights))
            return (
              <article key={name}>
                <small>{name}</small>
                <h2>{results.filter((r) => r.pass).length} / 4 통과</h2>
                {results.map((r, i) => (
                  <div className="ml-row" key={i}>
                    <code>{vector(pairs[i])}</code>
                    <span>
                      {r.output} · {r.pass ? '통과' : '실패'}
                    </span>
                  </div>
                ))}
              </article>
            )
          })}
        </div>
        <div className="j-output">
          두 층만 쌓으면 반대 방향의 차이가 상쇄됩니다. ReLU를 넣으면 양의 차이가 남습니다. 규칙이 명확한 이
          네 경우는 두 값이 다른지 직접 비교해도 됩니다.
        </div>
        <p>
          지원팀의 두 표시도 같은 조합입니다. 재도전에서는 기존 분류기를 고정하고 처리 방식을 바꾼 뒤,
          분류기를 교체한 결과를 따로 확인하세요.
        </p>
      </section>
    )
  return (
    <>
      {stage === 0 && (
        <p>
          메모장의 새 요구사항입니다. 오늘인지, 직전 선택이 사과인지 두 답이 다르면 귤을, 같으면 사과를
          추천하세요. 한 뉴런의 한계를 확인하려고 바나나는 추천 후보에서 잠시 뺐습니다.
        </p>
      )}
      <div className="j-duo ml-lab">
        <section className="j-surface">
          <small>개발자　/　{variants[mode]}</small>
          <h2>{stage === 0 ? '한 뉴런으로 몇 건까지 맞을까요?' : '음수는 어떻게 처리할까요?'}</h2>
          {stage === 0 ? (
            <>
              {['오늘 가중치', '직전 사과 가중치', '편향'].map((name, i) => (
                <label key={name} className="ml-slider">
                  <span className="j-row">
                    {name}
                    <b>{weights[i]}</b>
                  </span>
                  <input
                    type="range"
                    min="-2"
                    max="2"
                    step="0.5"
                    aria-label={name}
                    value={weights[i]}
                    onChange={(e) =>
                      update({ weights: weights.map((w, j) => (j === i ? Number(e.target.value) : w)) })
                    }
                  />
                </label>
              ))}
              <button onClick={() => update({ weights: defaults })}>뉴런 초기화</button>
              <p>점수가 양수면 귤, 0 이하면 사과입니다. 한 곳을 고칠 때 어느 칸이 틀리는지 살펴보세요.</p>
              <details>
                <summary>왜 네 건을 모두 맞출 수 없을까요?</summary>
                <p>
                  두 가중치를 더하고 편향을 두 번 더한 값은 두 대각선의 점수 합과 각각 같습니다. 같은 합이
                  한쪽은 양수, 다른 쪽은 0 이하여야 하므로 불가능합니다.
                </p>
              </details>
            </>
          ) : (
            <>
              <p>첫 층에 서로 반대인 두 행을 둡니다. 앞 단계의 슬라이더와 별개인 고정 가중치입니다.</p>
              {toggle}
              <div className="ml-flow" aria-live="polite">
                <small>입력　[오늘, 직전 사과]</small>
                <strong>{vector([m.a, m.b])}</strong>
                <small>첫 층　[오늘 − 사과, 사과 − 오늘]</small>
                <strong>{vector(m.raw)}</strong>
                <small>{active ? 'ReLU　음수를 0으로' : '그대로 전달'}</small>
                <strong>{vector(m.hidden)}</strong>
                <small>출력층　두 값의 합 − 0.5</small>
                <strong>
                  {m.score} → {m.output}
                </strong>
              </div>
            </>
          )}
        </section>
        <section className="j-surface">
          <small>추천 검사　/　칸을 선택해 입력 바꾸기</small>
          <h2 aria-live="polite">{hits} / 4 통과</h2>
          <div className="ml-board">
            {[2, 3, 0, 1].map((i) => (
              <button key={i} aria-pressed={i === index} onClick={() => update({ index: i })}>
                <code>
                  {vector(pairs[i])} · {rows[i].pass ? '통과' : '실패'}
                </code>
                <b>{rows[i].output}</b>
                <small>목표 {rows[i].expected}</small>
              </button>
            ))}
          </div>
          <p>
            {m.memo} · {vector([m.a, m.b])}
          </p>
          <div className="j-output">
            {stage === 0
              ? m.a +
                ' × ' +
                weights[0] +
                ' + ' +
                m.b +
                ' × (' +
                weights[1] +
                ') + (' +
                weights[2] +
                ') = ' +
                m.score
              : vector(m.raw) + ' → ' + vector(m.hidden)}
            <br />
            {m.a ? '오늘' : '어제'} 나는 <b>{m.output}</b>
          </div>
          <small>첫 값은 오늘, 둘째 값은 직전 사과입니다. 참은 1, 거짓은 0입니다.</small>
        </section>
      </div>
    </>
  )
}

export default function Mlp(props: Props) {
  if (props.screen) return <DispatchPractice key={props.screen} {...props} />
  return (
    <>
      <Lab {...props} />
      <DispatchRecord state={props.state} reset={props.reset} />
    </>
  )
}
