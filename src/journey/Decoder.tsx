import { useState } from 'react'
import { Choices } from './Choices'
import { SourceFile } from './SourceFile'
import { ChapterRecord, type BlockState } from './Block'
import type { MaskState } from './Mask'
import type { HeadsState } from './Heads'
import type { PositionState } from './Position'
import { variants, blockRun, vec, fmtBlock as f } from './blockData'
import { vocab, versions, limits, decode, decoderFile, memoRun, nameIds } from './decoderData'
import './backprop.css'
import './decoder.css'

export type DecoderState = {
  first?: number
  cause?: number
  consulted?: boolean
  mode?: number
  count?: number
  retry?: number
  decision?: number
  transfer?: number
}
const guesses = [
  '두 번째 수치 전에 한도에 닿았다',
  '두 수치 뒤에서 판단이 잘렸다',
  '내용은 다 나왔지만 종료 신호는 못 봤다',
  '모델이 종료 신호를 냈다',
]
const actions = ['첫 설정 유지', '재도전 설정 채택', '자동 인계 보류 · 원문 전달']
function Memo({ choice, title }: { choice: number; title: string }) {
  const r = memoRun(choice)
  return (
    <article className="j-surface">
      <small>
        {title} · {limits[choice]}
      </small>
      <h2>
        필수 항목 {r.hits}/3 · 생성 {r.generated.length}토큰
      </h2>
      <div className="j-output">
        {r.generated
          .filter((i) => i !== 5)
          .map((i) => vocab[i])
          .join(' · ')}
      </div>
      <p>{r.ended ? '종료 토큰 확인' : '길이 제한 도달 · 종료 미확인'}</p>
    </article>
  )
}
function Generator({
  run,
  count,
  change,
}: {
  run: ReturnType<typeof decode>
  count: number
  change: (n: number) => void
}) {
  const done = count === run.frames.length
  const index = Math.min(count, run.frames.length - 1)
  const frame = run.frames[index]
  const ids = done ? frame.after : frame.before
  const previous = run.frames[count - 1]
  const actual = run.generated.slice(0, count).filter((id) => id !== 5)
  return (
    <section className="j-surface bp-review">
      <small>생성 {count}회 / 최대 6회 · 입력 두 토큰에서 시작</small>
      <h2>
        {done
          ? run.ended
            ? '종료 토큰을 만나 멈췄습니다'
            : '최대 생성 횟수 6회에 도달했습니다'
          : index + 1 + '번째 토큰의 점수를 확인하세요'}
      </h2>
      <div className="dc-strip" aria-label="현재 입력">
        {ids.map((id, j) => (
          <span key={j} data-new={j >= 2}>
            <small>ID {id}</small>
            {vocab[id]}
          </span>
        ))}
      </div>
      <p>
        현재 메모 · {actual.length ? actual.map((i) => vocab[i]).join(' · ') : '아직 출력한 문구가 없습니다.'}
      </p>
      <div className="bp-row">
        {done ? '마지막 계산' : '이번 계산'} · ID → 임베딩 → 마지막 블록{' '}
        <b>
          [{frame.before.length}] → [{frame.before.length}, 3] → [3]
        </b>
      </div>
      <div className="bp-row">
        블록 출력 y <b>{vec(frame.block.y)}</b>
      </div>
      <div className="bp-row">
        어휘 투영 y × W <b>[3] × [3, 6] → [6]</b>
      </div>
      <div className="dc-bars" aria-live="polite">
        <div className="dc-line">
          <small>토큰</small>
          <small>로짓</small>
          <small>Softmax 확률</small>
          <small>%</small>
        </div>
        {vocab.map((token, i) => (
          <div key={token} className="dc-line" data-top={frame.next === i}>
            <span>{token}</span>
            <span>{frame.logits[i].toFixed(2)}</span>
            <span className="dc-bar">
              <i style={{ width: 100 * frame.probs[i] + '%' }} />
            </span>
            <b>{(100 * frame.probs[i]).toFixed(1)}</b>
          </div>
        ))}
      </div>
      <details className="dc-detail">
        <summary>최고 점수의 계산 보기 · {vocab[frame.next]}</summary>
        <p>
          {frame.block.y.map((n, i) => '(' + f(n) + ') × (' + run.w[i][frame.next] + ')').join(' + ')} ≈{' '}
          {f(frame.logits[frame.next])}
        </p>
        <p>반올림 전 값으로 계산합니다. 가장 큰 로짓의 ID {frame.next}번을 선택합니다.</p>
      </details>
      <div className="j-output" role="status">
        {done
          ? run.ended
            ? '완료 · 종료 토큰은 본문에서 제외했습니다.'
            : '중단 · 종료 신호가 없습니다. 자동 인계를 보류하세요.'
          : frame.next === 5
            ? '다음 토큰은 <끝>입니다. 본문에는 붙이지 않습니다.'
            : '다음 토큰 · ' + vocab[frame.next]}
      </div>
      <p>
        {run.mode === 1
          ? '출력 행렬만 바꿨습니다. 이 초기값에서는 입력이 늘어도 같은 단어를 반복합니다.'
          : run.mode === 2
            ? '출력은 했지만 입력을 갱신하지 않아 매번 같은 두 ID를 읽습니다.'
            : '최고 점수의 토큰을 하나씩 붙여 입력 길이와 점수 순위가 어떻게 바뀌는지 보세요.'}
      </p>
      {previous && (
        <div className="bp-row" aria-live="polite">
          {previous.next === 5 ? '종료 신호 처리 완료' : '방금 출력 · ' + vocab[previous.next]}
          <b>
            입력 길이 {previous.before.length} → {previous.after.length}
          </b>
        </div>
      )}
      <div className="j-controls">
        <button disabled={count === 0} onClick={() => change(count - 1)}>
          한 단계 뒤로
        </button>
        <button onClick={() => change(done ? 0 : count + 1)}>
          {done
            ? '생성 다시 보기'
            : frame.next === 5
              ? '종료 신호 처리'
              : run.mode === 2
                ? '출력만 하고 계속'
                : '한 토큰 붙이기'}
        </button>
      </div>
    </section>
  )
}
export default function Decoder({
  stage,
  state,
  update,
  restart,
  position,
  mask,
  heads,
  block,
}: {
  stage: number
  state: DecoderState
  update: (s: DecoderState) => void
  restart: () => void
  position: PositionState
  mask: MaskState
  heads: HeadsState
  block: BlockState
}) {
  const [selected, inspect] = useState<number | null>(null)
  const { first, cause, mode = 0, count = 0, retry, decision, transfer } = state
  const run = decode(mode)
  const index = Math.min(count, run.frames.length - 1)
  const record = (
    <>
      {first !== undefined && (
        <details className="mission">
          <summary>생성 기록 · {limits[first]}</summary>
          <p>
            {state.consulted ? '이론 참고 · ' : ''}첫 출력 · {nameIds(memoRun(first).generated)}
          </p>
          {cause !== undefined && <p>원인 예상 · {guesses[cause]}</p>}
          {retry !== undefined && (
            <p>
              재도전 · {limits[retry]} · {nameIds(memoRun(retry).generated)}
            </p>
          )}
          {decision !== undefined && <p>판정 · {actions[decision]}</p>}
          <button onClick={restart}>디코더만 다시 시작</button>
        </details>
      )}
      <details className="mission">
        <summary>Transformer 블록 · 앞선 요약 기록</summary>
        {block.first !== undefined && (
          <p>
            첫 요약 · {variants[block.first]} · {blockRun(block.first).hits}/3
          </p>
        )}
        {block.retry !== undefined && (
          <p>
            재도전 · {variants[block.retry]} · {blockRun(block.retry).hits}/3
          </p>
        )}
        <a href="#lab/block">요약 버전 비교하기</a>
      </details>
      <ChapterRecord position={position} mask={mask} heads={heads} />
    </>
  )
  if (stage === 1 || stage === 2)
    return (
      <>
        <Choices
          label="생성 방식"
          items={versions}
          value={mode}
          change={(i) => update({ mode: i, count: 0 })}
        />
        <Generator run={run} count={count} change={(i) => update({ count: i })} />
        {stage === 2 && (
          <div className="j-ide">
            <aside>
              <small>▾　MY-AI</small>
              <button aria-pressed="true" onClick={() => inspect(null)}>
                decoder.py<span className="j-role">어휘 투영과 반복 생성</span>
              </button>
            </aside>
            <section className="j-editor">
              <SourceFile
                file={decoderFile(run, index)}
                selected={selected}
                inspect={inspect}
                highlighted={[4, 17, 18, 19, 20, 23]}
              />
              <section className="j-shell">
                <small>터미널 출력 예시 · {index + 1}번째 계산까지 실행한 경우</small>
                <code>$ python decoder.py</code>
                <div className="j-output" role="status">
                  {run.frames[index].output
                    .filter((i) => i !== 5)
                    .map((i) => vocab[i])
                    .join('\n')}
                </div>
              </section>
            </section>
          </div>
        )}
        {record}
      </>
    )
  const a = first === undefined ? undefined : memoRun(first)
  const b = retry === undefined ? undefined : memoRun(retry)
  return (
    <>
      <section className="j-surface bp-review">
        <small>사건 E · 09:00 인수인계 메모 / 생성 예산 4토큰</small>
        <h2>두 수치와 경고를 어디까지 생성할까요?</h2>
        <p>
          원문은 응답 190ms, 대기열 92%로 대기열만 경고 대상입니다. 세 항목을 모두 쓰고 종료 신호까지 확인해야
          자동으로 넘길 수 있습니다.
        </p>
        <p>
          앞 실습의 C 블록과 예시 출력 행렬을 고정합니다. 각 문구와 종료 신호를 한 토큰씩 셉니다. 자유 생성은
          종료 신호까지 이어 가되 여섯 번에서 멈춥니다.
        </p>
        {stage === 0 ? (
          first === undefined ? (
            <Choices label="첫 생성 길이" items={limits} change={(i) => update({ first: i })} />
          ) : (
            <>
              <Memo title="첫 메모" choice={first} />
              <h2>어디서 왜 멈췄을까요?</h2>
              <Choices label="원인 예상" items={guesses} value={cause} change={(i) => update({ cause: i })} />
              {cause !== undefined && (
                <p>블록의 세 숫자가 어떤 문구로 바뀌고 언제 다시 입력되는지 추적하세요.</p>
              )}
            </>
          )
        ) : first === undefined || !a || cause === undefined ? (
          <a href="#lab/decoder">첫 메모 생성부터 시작하기</a>
        ) : (
          <>
            <p>
              첫 예상 · {guesses[cause]}　/　{cause === first ? '예상 일치' : '다시 확인'} · {guesses[first]}
            </p>
            <p>개발 화면의 실패 설정은 제외하고 같은 입력과 같은 예시 투영에서 길이만 바꿉니다.</p>
            <Choices
              label="재도전 길이"
              items={limits}
              value={retry}
              change={(i) => update({ retry: i, decision: undefined, transfer: undefined })}
            />
            {retry !== undefined && b && (
              <>
                <div className="bp-compare dc-compare">
                  <Memo title="첫 메모" choice={first} />
                  <Memo title="재도전" choice={retry} />
                </div>
                <h2>
                  본문 보존 {a.hits === b.hits ? '유지' : b.hits > a.hits ? '개선' : '악화'} · {a.hits} →{' '}
                  {b.hits}건
                </h2>
                <p>
                  생성량 {a.generated.length} → {b.generated.length}토큰 · 종료 {a.ended ? '확인' : '미확인'}{' '}
                  → {b.ended ? '확인' : '미확인'}. 본문이 같아도 종료 여부는 다를 수 있습니다.
                </p>
                <Choices
                  label="인계 결정"
                  items={actions}
                  value={decision}
                  change={(i) => update({ decision: i })}
                />
                {decision !== undefined && (
                  <>
                    <p>
                      {decision === 2
                        ? '자동 인계를 멈추고 원문과 종료 기록을 전달합니다.'
                        : (decision === 0 ? a : b).pass
                          ? '이 사례의 세 항목과 종료 신호, 예산을 모두 충족합니다.'
                          : '필수 항목이나 종료 신호가 빠졌습니다. 자동 인계를 보류하세요.'}
                    </p>
                    <h2>새 업무 · 취소 안내 검수</h2>
                    <p>
                      가상 규정은 “출발 24시간 전까지 무료 취소, 이후 수수료 20%”입니다. 생성 결과는 “출발
                      24시간 전까지 무료 취소, 이후”에서 길이 제한으로 끊겼습니다.
                    </p>
                    <Choices
                      label="취소 안내 판단"
                      items={[
                        '첫 조건만 발송',
                        '한도를 늘려 다시 생성한 뒤 원문과 대조',
                        '자동 발송 보류 · 담당자 확인',
                      ]}
                      value={transfer}
                      change={(i) => update({ transfer: i })}
                    />
                    {transfer !== undefined && (
                      <div className="j-output">
                        {
                          [
                            '수수료 조건이 누락됐습니다. 발송을 보류하세요.',
                            '재생성 결과는 “출발 24시간 전까지 무료 취소, 이후 수수료 20%”와 종료 신호입니다. 두 조건이 원문과 일치합니다.',
                            '미완성 문구와 원문을 함께 넘깁니다.',
                          ][transfer]
                        }{' '}
                        종료 신호만으로 사실성을 보장할 수 없습니다.
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
      </section>
      {record}
    </>
  )
}
