import { useState } from 'react'
import { Choices } from './Choices'
import { SourceFile } from './SourceFile'
import type { CleanState } from './Clean'
import { firstIds, review, strategies } from './cleanData'
import {
  reserve,
  restore,
  assessBatch,
  bpeFile,
  bytes,
  corpus,
  encode,
  hex,
  log,
  model,
  piece,
  plans,
  requests,
  samples,
} from './bpeData'
import './backprop.css'
import './bpe.css'

export type BpeState = {
  forecast?: number
  first?: number
  cause?: number
  consulted?: boolean
  step?: number
  sample?: number
  reverse?: number
  retry?: number
  decision?: number
  transfer?: number
}
const forecasts = ['한 건', '두 건', '세 건']
const causes = [
  '입력과 출력 예약을 합치면 한도를 넘는다',
  '필수 경로를 빼서 정보가 사라졌다',
  '모든 경로가 한도 안에 들어갔다',
]
const decisions = ['첫 묶음 유지', '새 묶음 채택', '자동 전송 보류 · 원문 인계']
function Result({ plan, title, compare = false }: { plan: number; title: string; compare?: boolean }) {
  const r = assessBatch(plan),
    base = assessBatch(plan, 0)
  return (
    <article className="j-surface">
      <small>
        {title} · {plans[plan]}
      </small>
      <h2>
        전달 경로 {r.delivered}/3 · 초과 {r.overflow}회
      </h2>
      {r.batches.map((b, i) => (
        <div className="bp-row" key={i}>
          <span>
            {b.ids.map((j) => j + 1).join('·')}번 / {b.chars}자
          </span>
          <b>
            {b.length} + 8 = {b.length + 8} / 60 {b.fits ? '통과' : '초과'}
          </b>
        </div>
      ))}
      <p>BPE 20회 · 예약 포함 합계 {r.total}토큰</p>
      {compare && (
        <p>
          같은 묶음을 병합 없이 읽으면 {base.total}토큰 · 초과 {base.overflow}회 · 경로 {base.delivered}/3
        </p>
      )}
    </article>
  )
}
function Lab({
  step,
  sample,
  reverse,
  update,
}: {
  step: number
  sample: number
  reverse: number
  update: (s: BpeState) => void
}) {
  const r = model.rules[step - 1]
  const before = corpus.map((t) => encode(t, step - 1))
  const example = before.findIndex((row) => row.some((id, i) => id === r.left && row[i + 1] === r.right))
  const input = samples[sample],
    tokens = encode(input, step, !!reverse)
  return (
    <>
      <section className="j-surface bp-review">
        <small>어휘 만들기 · 학습용 A·B·C만 사용 · G·H 제외</small>
        <h2>가장 자주 이웃한 두 ID를 합치세요</h2>
        <p>
          경로와 메모를 한 줄씩 만들고 UTF-8 바이트 ID 256개에서 시작합니다. 문서 경계는 넘지 않습니다.
          동률이면 먼저 본 쌍을 고릅니다.
        </p>
        <div className="j-controls">
          <button disabled={step === 1} onClick={() => update({ step: step - 1 })}>
            이전 병합
          </button>
          <b>{step} / 20</b>
          <button disabled={step === 20} onClick={() => update({ step: step + 1 })}>
            다음 병합
          </button>
        </div>
        <Choices
          label="병합 바로가기"
          items={['1회 · 첫 쌍', '7회 · 파일', '12회 · 경로', '14회 · 확장자', '20회 · 전체']}
          value={[1, 7, 12, 14, 20].indexOf(step)}
          change={(i) => update({ step: [1, 7, 12, 14, 20][i] })}
        />
        <div aria-live="polite">
          <div className="bpe-rule">
            {[r.left, r.right, r.id].map((id, i) => (
              <div key={i}>
                <small>
                  {['왼쪽', '오른쪽', '새 토큰'][i]} · ID {id}
                </small>
                <b>{piece(id)}</b>
                <code>{hex(id) === piece(id) ? 'UTF-8 조각' : hex(id)}</code>
              </div>
            ))}
          </div>
          <div className="bp-row">
            이번 쌍 {r.count}회 등장 <b>어휘 {256 + step}개</b>
          </div>
          <details className="bpe-info">
            <summary>병합 전 빈도 상위 세 쌍 보기</summary>
            {model.candidates[step - 1].map((pair, i) => (
              <div className="bp-row" key={i}>
                {i === 0 ? '선택' : '후보'} · ID {pair.left} + {pair.right} <b>{pair.count}회</b>
              </div>
            ))}
            <p>선택한 쌍을 바꾼 뒤 다음 회차에서 빈도를 다시 셉니다.</p>
          </details>
          {corpus.map((t, i) => (
            <div className="bp-row" key={t}>
              <span>
                {'ABC'[i]}　{t}
              </span>
              <b>
                {before[i].length} → {encode(t, step).length}토큰
              </b>
            </div>
          ))}
          <p>
            예시 {'ABC'[example]}에서 ID {r.left}와 {r.right}를 {r.id}로 바꿉니다. 글자가 완성되지 않은 조각은
            16진수로, 공백은 ␣로 표시합니다.
          </p>
        </div>
      </section>
      <section className="j-surface bp-review">
        <small>새 입력에 규칙 적용 · 선택한 회차까지</small>
        <Choices
          label="입력 예시"
          items={['학습 A', '학습 B', '학습 C', '요청 1', '요청 2', '요청 3', '다국어 로그']}
          value={sample}
          change={(i) => update({ sample: i })}
        />
        <Choices
          label="적용 순서"
          items={['배운 순서', '역순 적용']}
          value={reverse}
          change={(i) => update({ reverse: i })}
        />
        <h2>{input}</h2>
        <div className="bpe-tokens" aria-label="토큰별 조각과 ID">
          {tokens.map((id, i) => (
            <span key={i} data-merged={id >= 256}>
              <small>{id}</small>
              {piece(id)}
            </span>
          ))}
        </div>
        <div className="j-output" role="status">
          {Array.from(input).length}자 · {bytes(input).length}바이트 → {tokens.length}토큰
        </div>
        <details className="bpe-info">
          <summary>토큰 ID에서 원문 복원하기</summary>
          <p>각 ID의 바이트를 순서대로 이어 붙인 뒤 한 번에 UTF-8로 읽습니다.</p>
          <p>복원 결과 · {restore(tokens)}</p>
          <p>
            {restore(tokens) === input ? '원문과 일치합니다.' : '원문과 다릅니다.'} 같은 글을 복원해도 ID
            순서가 다르면 모델은 다른 입력을 받습니다.
          </p>
        </details>
        <p>
          {reverse
            ? tokens.length === encode(input, step).length
              ? '이 입력에서는 토큰 수 차이가 없습니다. 학습 A에서 20회 규칙을 비교하세요.'
              : '먼저 만들어야 할 ID가 없어 일부 병합을 놓쳤습니다. 같은 글도 다른 ID로 전달됩니다.'
            : '초록색은 새 ID입니다. 병합을 늘려도 입력에 해당 쌍이 없으면 길이는 그대로입니다.'}
        </p>
      </section>
    </>
  )
}
export default function Bpe({
  stage,
  state,
  update,
  restart,
  clean,
}: {
  stage: number
  state: BpeState
  update: (s: BpeState) => void
  restart: () => void
  clean: CleanState
}) {
  const [selected, inspect] = useState<number | null>(null)
  const { forecast, first, cause, step = 1, sample = 0, reverse = 0, retry, decision, transfer } = state
  const record = (
    <>
      {first !== undefined && (
        <details className="mission">
          <summary>요청 묶음 기록 · {plans[first]}</summary>
          <p>
            {state.consulted ? '이론 참고 · ' : ''}첫 예상 · {forecasts[forecast!]} / 전달{' '}
            {assessBatch(first).delivered}/3
          </p>
          {cause !== undefined && <p>원인 예상 · {causes[cause]}</p>}
          {retry !== undefined && (
            <p>
              재도전 · {plans[retry]} · 전달 {assessBatch(retry).delivered}/3
            </p>
          )}
          {decision !== undefined && <p>{decisions[decision]}</p>}
          <button onClick={restart}>BPE만 다시 시작</button>
        </details>
      )}
      <details className="mission">
        <summary>이전 문서 평가와 학습 자료</summary>
        {clean.first !== undefined && (
          <p>
            첫 평가 · {strategies[clean.first]} · {review(firstIds(clean.first)).hits}/
            {firstIds(clean.first).length}건
          </p>
        )}
        {clean.retry && (
          <p>
            재평가 · {clean.retry.join(' · ')} · {review(clean.retry).hits}/{clean.retry.length}건
          </p>
        )}
        <p>평가표 선택과 관계없이 정제한 학습 원본 A·B·C로만 어휘를 만듭니다.</p>
        <a href="#lab/clean">데이터 정제 다시 보기</a>
      </details>
    </>
  )
  if (stage === 1 || stage === 2)
    return (
      <>
        <Lab step={step} sample={sample} reverse={reverse} update={update} />
        {stage === 2 && (
          <div className="j-ide">
            <aside>
              <small>▾　MY-AI</small>
              <button aria-pressed="true" onClick={() => inspect(null)}>
                bpe.py<span className="j-role">빈도 집계와 병합</span>
              </button>
            </aside>
            <section className="j-editor">
              <SourceFile
                file={bpeFile(step, sample, !!reverse)}
                selected={selected}
                inspect={inspect}
                highlighted={[13, 14, 16, 18]}
              />
              <section className="j-shell">
                <small>터미널 출력 예시 · 토큰 ID</small>
                <code>$ python bpe.py</code>
                <div className="j-output" role="status">
                  {JSON.stringify(encode(samples[sample], step, !!reverse))}
                </div>
              </section>
            </section>
          </div>
        )}
        {record}
      </>
    )
  const a = first === undefined ? undefined : assessBatch(first)
  const b = retry === undefined ? undefined : assessBatch(retry)
  const expected = a?.overflow ? 0 : a?.pass ? 2 : 1
  return (
    <>
      <section className="j-surface bp-review">
        <small>메모장 · 파일 검토 요청 / 한 번에 60토큰</small>
        <h2>파일 경로 세 개를 빠짐없이 전달하세요</h2>
        <p>
          요청마다 답변용 8토큰을 남깁니다. 입력은 최대 52토큰입니다. 여러 줄을 합칠 때는 줄바꿈 하나를
          넣습니다. 한도를 넘은 묶음은 통째로 거절됩니다.
        </p>
        {requests.map((line, i) => (
          <div key={line} className="bp-row">
            <span>
              {i + 1}　{line}
            </span>
            <b>
              {Array.from(line).length}자{stage === 3 && ' · ' + encode(line).length + '토큰'}
            </b>
          </div>
        ))}
        {stage === 0 ? (
          first === undefined ? (
            <>
              <h2>글자 수만 보고 한 번에 앞에서부터 몇 건까지 들어갈지 예상하세요</h2>
              <Choices
                label="건수 예상"
                items={forecasts}
                value={forecast}
                change={(i) => update({ forecast: i })}
              />
              {forecast !== undefined && (
                <>
                  <p>보낼 묶음을 고르세요. 수치는 실제 요금과 무관한 실습용 토큰 예산입니다.</p>
                  <Choices label="첫 묶음" items={plans} change={(i) => update({ first: i })} />
                </>
              )}
            </>
          ) : (
            <>
              <Result plan={first} title="첫 요청" />
              <h2>결과가 나온 이유를 예상하세요</h2>
              <Choices label="원인 예상" items={causes} value={cause} change={(i) => update({ cause: i })} />
              {cause !== undefined && <p>자주 등장한 바이트 쌍이 한 토큰으로 합쳐지는 과정을 확인하세요.</p>}
            </>
          )
        ) : first === undefined || !a || cause === undefined ? (
          <a href="#lab/bpe">첫 요청부터 시작하기</a>
        ) : (
          <>
            <p>
              첫 예상 · {forecasts[forecast!]} / 실제 앞 두 건은 줄바꿈 포함{' '}
              {assessBatch(1).batches[0].length}토큰입니다. 세 건은 {assessBatch(0).total - reserve}
              토큰입니다.
            </p>
            <p>
              {cause === expected ? '원인 예상 일치' : '원인 다시 확인'} · {causes[expected]}. 병합 20회와
              배운 순서를 고정하고 묶음만 다시 고르세요.
            </p>
            <Choices
              label="재도전 묶음"
              items={plans}
              value={retry}
              change={(i) => update({ retry: i, decision: undefined, transfer: undefined })}
            />
            {retry !== undefined && b && (
              <>
                <div className="bp-compare bpe-compare">
                  <Result plan={first} title="첫 요청" compare />
                  <Result plan={retry} title="재도전" compare />
                </div>
                <h2>
                  경로 전달{' '}
                  {a.delivered === b.delivered ? '유지' : b.delivered > a.delivered ? '개선' : '악화'} ·{' '}
                  {a.delivered} → {b.delivered}건
                </h2>
                <p>
                  예약 포함 {a.total} → {b.total}토큰입니다. 거절된 요청도 계획한 예산에 포함합니다. 경로를
                  모두 유지했다면 호출 수와 예산도 비교하세요.
                </p>
                <Choices
                  label="전송 결정"
                  items={decisions}
                  value={decision}
                  change={(i) => update({ decision: i })}
                />
                {decision !== undefined && (
                  <>
                    <p>
                      {decision === 2
                        ? '경로가 있는 원문을 담당자에게 전달합니다.'
                        : (decision === 0 ? a : b).pass
                          ? '세 경로를 모두 전달하고 답변 공간을 남겼습니다.'
                          : '한도 초과 또는 경로 누락입니다. 전송을 보류하세요.'}
                    </p>
                    <h2>새 업무 · 다국어 장애 로그</h2>
                    <p>
                      위험 표시와 전체 경로가 필요합니다. 원문은 “{log}”입니다. 이번 입력 한도는 20토큰입니다.
                    </p>
                    <Choices
                      label="로그 처리"
                      items={['글자 수만 보고 전송', '위험 표시를 삭제', '한도 확대 요청 · 원문 인계']}
                      value={transfer}
                      change={(i) => update({ transfer: i })}
                    />
                    {transfer !== undefined && (
                      <div className="j-output">
                        {transfer === 2
                          ? '두 근거를 보존했습니다.'
                          : transfer === 1
                            ? '위험 표시가 빠집니다.'
                            : '입력 한도를 넘습니다.'}{' '}
                        원문은 {Array.from(log).length}자지만 BPE로 {encode(log).length}토큰입니다. 기호를
                        지우면 {encode(log.split(' ')[1]).length}토큰이 돼도 필수 근거가 사라집니다.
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
