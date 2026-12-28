import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { embed, embeddingFile, fmt, memos, table, vocab } from './embeddingData'
import { VersionPractice, VersionRecord, type VersionProps, type VersionState } from './VersionPractice'
import './embedding.css'

type Props = VersionProps & {
  stage: number
  steps: StepState
  screen?: 'first' | 'cause' | VersionState['stage']
}

function Editor({ sample, encoder, steps }: { sample: number; encoder: number; steps: StepState }) {
  const [selected, inspect] = useState<number | null>(null)
  const m = embed(sample, encoder)
  const file = embeddingFile(sample, encoder)
  const frames = [
    { title: '두 토큰의 번호', lines: [1, 2, 3, 4], out: 'ids = ' + fmt(m.ids) },
    {
      title: '모델 표에서 두 행 조회',
      lines: [5, ...m.ids.map((i) => 6 + i), 10, 11],
      out: m.ids.map((i) => fmt(table[i])).join(' → '),
    },
    { title: '순서대로 연결', lines: [12], out: 'x = ' + fmt(m.x) },
    { title: '두 후보의 점수', lines: [13, 14], out: 'scores = ' + fmt(m.scores) },
    { title: '추천 또는 보류', lines: m.result === '보류' ? [15, 16] : [15, 17, 18], out: m.result },
  ]
  const { frame, controls } = useSteps(steps, frames.length, '코드')
  const current = frames[frame]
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
        <SourceFile file={file} selected={selected} inspect={inspect} highlighted={current.lines} />
        <section className="j-shell">
          <small>{frame === 4 ? '터미널 출력 예시' : '중간값 해설'}</small>
          <code>$ python embedding.py</code>
          <div className="j-output" aria-live="polite">
            {current.out}
          </div>
          {controls}
        </section>
      </section>
      <section className="j-preview">
        <small>실행 과정　/　{frame + 1} of 5</small>
        <h2>{current.title}</h2>
        <p>변환기 v{encoder + 1} · 모델 표 v2</p>
        <div className="j-output">
          {m.memo}
          <br />
          {fmt(m.ids)} → {m.read.join(' ')}
        </div>
        <p>2행의 어휘 순서만 바꿔 보세요. 6~9행은 고정됩니다.</p>
        {frame === 4 && (
          <p>
            {m.mismatch
              ? '번호는 유효하지만 다른 단어의 행을 읽었습니다.'
              : m.unknown
                ? '0번 입력을 감지해 추천을 멈췄습니다.'
                : '두 단어 모두 의도한 행을 읽었습니다.'}
          </p>
        )}
      </section>
    </div>
  )
}
function Lab({ stage, state, update, steps }: Props) {
  const { sample = 0, encoder = 0, slot = 0 } = state
  const m = embed(sample, encoder)
  const controls = (
    <>
      <div className="j-choices" role="group" aria-label="메모 입력">
        {memos.map((memo, i) => (
          <button key={memo} aria-pressed={sample === i} onClick={() => update({ sample: i })}>
            {memo}
          </button>
        ))}
      </div>
      <div className="j-choices" role="group" aria-label="토큰 변환기">
        {vocab.map((_, i) => (
          <button key={i} aria-pressed={encoder === i} onClick={() => update({ encoder: i })}>
            변환기 v{i + 1}
          </button>
        ))}
        <small>모델 표 v2 고정</small>
      </div>
    </>
  )
  if (stage === 2)
    return (
      <>
        {controls}
        <Editor sample={sample} encoder={encoder} steps={steps} />
      </>
    )
  if (stage === 3)
    return (
      <section className="j-surface">
        <h2>같은 메모를 두 변환기에 넣어 보세요</h2>
        <p>
          모델은 v2 표를 읽습니다. ‘오늘 나는’은 바나나, ‘어제 나는’은 사과가 목표입니다. 미등록 단어는
          보류합니다.
        </p>
        <div className="emb-check">
          {[0, 1, 3, 4].map((i) => (
            <article key={i}>
              <h2>{memos[i]}</h2>
              {[0, 1].map((v) => {
                const r = embed(i, v)
                return (
                  <div key={v} className="emb-case">
                    <b>
                      v{v + 1}　{fmt(r.ids)}
                    </b>
                    <span>
                      {r.read.join(' ')} → {r.result}
                    </span>
                    <small>{r.mismatch ? '다른 행 조회' : r.unknown ? '미등록 · 원문 확인' : '일치'}</small>
                  </div>
                )
              })}
            </article>
          ))}
        </div>
        <div className="j-output">
          ‘내일’과 ‘모레’는 모두 0번으로 바뀝니다. 변환기와 표를 맞춰도 사전에 없는 말은 구분되지 않습니다.
        </div>
        <p>
          지원팀으로 돌아가서 버전 오류와 미등록을 따로 처리하세요. 원문을 다시 읽어야 하는 건은 몇 건일까요?
        </p>
      </section>
    )
  return (
    <>
      {stage === 0 && (
        <p>
          이제 ‘오늘인지’ 같은 표시를 직접 넣는 대신 메모 두 단어를 입력합니다. 변환기가 만든 번호를 모델이
          같은 단어로 읽는지 확인하세요.
        </p>
      )}
      {controls}
      {stage === 0 ? (
        <div className="j-duo emb-lab">
          <section className="j-surface">
            <small>어휘 대조　/　ID는 0부터 시작</small>
            <h2>같은 번호가 같은 단어일까요?</h2>
            <div className="emb-line">
              <small>ID</small>
              <small>변환기 v{encoder + 1}</small>
              <small>모델 v2</small>
            </div>
            {vocab[1].map((word, i) => (
              <div key={word} className={'emb-line' + (m.ids.includes(i) ? ' emb-lit' : '')}>
                <code>{i}</code>
                <b>{vocab[encoder][i]}</b>
                <b>{word}</b>
              </div>
            ))}
            <p>
              vocab.py에서 본 방식으로 메모 전용 어휘 네 개를 만듭니다. 여기서는 공백으로 자르고 모르는 말에
              0번을 줍니다.
            </p>
          </section>
          <section className="j-surface" aria-live="polite">
            <small>입력 추적　/　{m.memo}</small>
            <h2>
              {m.unknown
                ? '원래 단어를 잃었습니다'
                : m.mismatch
                  ? '모델이 다른 단어를 읽습니다'
                  : '두 단어가 일치합니다'}
            </h2>
            <div className="emb-flow">
              <small>변환기가 보낸 ID</small>
              <strong>{fmt(m.ids)}</strong>
              <small>같은 변환기로 다시 읽기</small>
              <strong>{m.restored.join(' ')}</strong>
              <small>모델 표에서 읽은 단어</small>
              <strong>{m.read.join(' ')}</strong>
            </div>
            <p>
              {m.unknown
                ? '내일과 모레를 번갈아 선택하세요. 원문 없이 두 표현을 복원할 수 있을까요?'
                : '오늘과 어제의 ID를 대조하세요. 변환기 자체의 복원 검사가 통과해도 모델에서 읽은 말이 다를 수 있습니다.'}
            </p>
          </section>
        </div>
      ) : (
        <div className="j-duo emb-lab">
          <section className="j-surface">
            <small>임베딩 표 E　/　4행 × 2열</small>
            <h2>어느 행을 가져올까요?</h2>
            <div className="j-choices" role="group" aria-label="조회할 토큰">
              {m.tokens.map((t, i) => (
                <button key={i} aria-pressed={slot === i} onClick={() => update({ slot: i })}>
                  {i + 1}번째 · {t}
                </button>
              ))}
            </div>
            {table.map((row, i) => (
              <div key={i} className={'emb-line' + (m.ids[slot] === i ? ' emb-lit' : '')}>
                <code>{i}</code>
                <b>{vocab[1][i]}</b>
                <code>{fmt(row)}</code>
              </div>
            ))}
            <div className="j-output" role="status">
              {m.tokens[slot]} → ID {m.ids[slot]} → {m.read[slot]} {fmt(table[m.ids[slot]])}
            </div>
            <small>교육용으로 정한 값입니다. 같은 토큰은 위치와 관계없이 같은 행을 사용합니다.</small>
          </section>
          <section className="j-surface" aria-live="polite">
            <small>두 토큰 × 두 값　/　순서대로 연결</small>
            <h2>네 숫자가 추천을 바꿉니다</h2>
            <div className="emb-strip">
              {m.ids.map((id, i) => (
                <div className={i === slot ? 'emb-lit' : ''} key={i}>
                  <small>
                    {i + 1}번째 · {m.read[i]}
                  </small>
                  <strong>{fmt(table[id])}</strong>
                </div>
              ))}
            </div>
            <div className="j-output">
              x = {fmt(m.x)}
              <br />
              바나나 · 사과 점수 {fmt(m.scores)}
            </div>
            <div className="j-paper">
              <small>고객 메모장</small>
              <div>
                {m.memo} <b>{m.result}</b>
              </div>
            </div>
            <p>
              {m.unknown
                ? '미등록이면 점수에 관계없이 보류합니다.'
                : m.mismatch
                  ? '단어와 다른 행을 읽어도 점수는 계산됩니다.'
                  : '‘오늘 나는’과 ‘나는 오늘’을 바꿔 보세요. 연결한 순서가 바뀌면 다른 가중치가 곱해집니다.'}
            </p>
            <small>점수는 확률이 아닙니다. 다음 단계에서 계산을 확인합니다.</small>
          </section>
        </div>
      )}
    </>
  )
}
export default function Embedding(props: Props) {
  if (props.screen) return <VersionPractice key={props.screen} {...props} />
  return (
    <>
      <Lab {...props} />
      <VersionRecord state={props.state} reset={props.reset} />
    </>
  )
}
