import { useState } from 'react'
import { Choices } from './Choices'
import { SourceFile } from './SourceFile'
import {
  approved,
  candidates,
  clean,
  cleanFiles,
  docs,
  firstIds,
  listIds,
  review,
  strategies,
} from './cleanData'
import './backprop.css'
import './clean.css'

export type CleanState = {
  first?: number
  cause?: number
  forecast?: number
  consulted?: boolean
  filter?: number
  dedup?: number
  index?: number
  file?: number
  draft?: string[]
  retry?: string[]
  decision?: number
  transfer?: number
}
const forecasts = ['새 문서에서도 80% 이상', '새 문서에서는 80% 미만', '이 기록만으로 판단 보류']
const causes = [
  '사본과 출처 미확인 자료가 모두 섞였다',
  '학습 원본의 사본이 남았다',
  '출처 미확인 자료가 남았다',
  '허용된 새 원본만 남았다',
]
const decisions = ['첫 평가표 채택', '재구성한 평가표 채택', '비교 중단 · 담당자에게 검토 요청']
const printIds = (ids: string[]) => '[' + ids.map((id) => "'" + id + "'").join(', ') + ']'
function Score({ ids, title, reveal }: { ids: string[]; title: string; reveal: boolean }) {
  const r = review(ids)
  return (
    <article className="j-surface">
      <small>
        {title} · {listIds(r.rows)} · 입력 {r.tokens}토큰
      </small>
      <h2>
        적중 {r.hits}/{r.rows.length}건 · {Math.round((100 * r.hits) / r.rows.length)}%
      </h2>
      {r.rows.map((d) => (
        <div key={d.id} className="bp-row">
          <span>
            {d.id}　{d.prediction} {d.correct ? '✓' : '→ 정답 ' + d.file}
          </span>
          <b>
            {reveal
              ? d.copy
                ? d.copy.id + '의 사본'
                : d.valid
                  ? '새 원본'
                  : '출처 미확인'
              : d.correct
                ? '적중'
                : '오답'}
          </b>
        </div>
      ))}
      {reveal && (
        <p>
          제외 대상 {r.risks}건 · 빠진 새 원본 {listIds(r.missing)}
          <br />
          {r.pass ? '평가 구성 충족' : '평가 구성 미달'}
        </p>
      )}
    </article>
  )
}
function Editor({
  run,
  index,
  file,
  change,
  track,
}: {
  run: ReturnType<typeof clean>
  index: number
  file: number
  change: (i: number) => void
  track: (i: number) => void
}) {
  const [selected, inspect] = useState<number | null>(null)
  const files = cleanFiles(run, index)
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        {files.map((f, i) => (
          <button
            key={f.name}
            aria-pressed={i === file}
            onClick={() => {
              inspect(null)
              change(i)
            }}
          >
            {f.name}
            <span className="j-role">{f.role}</span>
          </button>
        ))}
      </aside>
      <section className="j-editor">
        <SourceFile
          file={files[file]}
          selected={file === 0 && selected !== null ? index + 1 : selected}
          inspect={(line) => {
            if (file === 0 && line !== null) track(line - 1)
            inspect(line)
          }}
          highlighted={file === 0 ? [index + 1] : [8, 10, 14]}
        />
        <section className="j-shell">
          <small>터미널 출력 예시 · 평가용 문서 ID</small>
          <code>$ python clean.py</code>
          <div className="j-output" role="status">
            {printIds(run.test.map((d) => d.id))}
          </div>
        </section>
      </section>
    </div>
  )
}
export default function Clean({
  stage,
  state,
  update,
  restart,
}: {
  stage: number
  state: CleanState
  update: (s: CleanState) => void
  restart: () => void
}) {
  const {
    first,
    cause,
    forecast,
    filter = 0,
    dedup = 0,
    index = 4,
    file = 0,
    retry,
    decision,
    transfer,
  } = state
  const ids = first === undefined ? undefined : firstIds(first)
  const draft = state.draft ?? ids ?? []
  const run = clean(!!filter, !!dedup)
  const current = run.trace[index]
  const record = first !== undefined && ids && (
    <details className="mission">
      <summary>문서 평가 기록 · {strategies[first]}</summary>
      <p>
        {state.consulted ? '이론 참고 · ' : ''}예상 · {forecasts[forecast!]}
        {cause !== undefined && ' / 원인 예상 · ' + causes[cause]}
      </p>
      <p>
        첫 평가 · {ids.join(' · ')} · {review(ids).hits}/{ids.length}건
      </p>
      {retry && (
        <p>
          재도전 · {retry.join(' · ')} · {review(retry).hits}/{retry.length}건
        </p>
      )}
      {decision !== undefined && <p>판정 · {decisions[decision]}</p>}
      <button onClick={restart}>데이터 정제만 다시 시작</button>
    </details>
  )
  if (stage === 1 || stage === 2)
    return (
      <>
        <Choices
          label="출처 필터"
          items={['모든 출처 통과', '허용 출처만 통과']}
          value={filter}
          change={(i) => update({ filter: i })}
        />
        <Choices
          label="중복 제거"
          items={['사본 유지', '원본별 첫 건만']}
          value={dedup}
          change={(i) => update({ dedup: i })}
        />
        <section className="j-surface bp-review">
          <small>개발자 · notes.jsonl → clean.py</small>
          <h2>여덟 건을 검사한 다음 분할하세요</h2>
          <p>
            목표는 팀 위키와 팀 코드에서 원본별 첫 건만 남기는 것입니다. 위의 두 검사를 켜고 끄며 결과를
            비교하세요. 남은 자료의 앞 세 건은 학습용, 나머지는 평가용입니다.
          </p>
          {stage === 1 ? (
            <div className="cl-rows" role="group" aria-label="문서별 처리 결과">
              {run.trace.map(({ doc, reason }, i) => (
                <button
                  key={doc.id}
                  data-split={reason}
                  aria-pressed={index === i}
                  onClick={() => update({ index: i })}
                >
                  <b>{doc.id}</b>
                  <span>
                    {doc.text}
                    <small>
                      {doc.source} · 원본 {doc.original}
                    </small>
                  </span>
                  <strong>{reason}</strong>
                </button>
              ))}
            </div>
          ) : (
            <Choices
              label="추적할 문서"
              items={docs.map((d) => d.id)}
              value={index}
              change={(i) => update({ index: i })}
            />
          )}
          <div className="j-output" role="status">
            {current.doc.id} · {current.doc.text} → {current.reason}
          </div>
          <p>
            {approved(current.doc) ? '허용된 출처입니다.' : '허용 범위를 확인할 때까지 제외해야 합니다.'}{' '}
            {current.first
              ? '행 ID가 달라도 ' + current.first.id + '와 같은 원본입니다.'
              : '앞서 통과한 문서 중에는 같은 원본이 없습니다.'}
          </p>
          <div className="cl-split">
            <div>
              <small>학습 · {run.train.length}건</small>
              <b>{listIds(run.train)}</b>
            </div>
            <div>
              <small>평가 · {run.test.length}건</small>
              <b>{listIds(run.test)}</b>
            </div>
            <div>
              <small>제외 · {docs.length - run.kept.length}건</small>
              <b>{listIds(docs.filter((d) => !run.kept.includes(d)))}</b>
            </div>
          </div>
          <p>
            {run.filter && run.dedup
              ? '학습과 평가에 겹친 원본이 없고 출처가 모두 확인됐습니다.'
              : '평가에 남은 제외 대상 ' +
                review(run.test.map((d) => d.id)).risks +
                '건 · D와 E의 원본 번호, F의 출처를 확인하세요.'}
          </p>
        </section>
        {stage === 2 && (
          <Editor
            run={run}
            index={index}
            file={file}
            track={(i) => update({ index: i })}
            change={(i) => update({ file: i })}
          />
        )}
        {record}
      </>
    )
  const before = ids && review(ids),
    after = retry && review(retry)
  return (
    <>
      <section className="j-surface bp-review">
        <small>9장 · 메모장 파일 추천기 / 가상 평가 자료</small>
        <h2>처음 보는 메모에도 올바른 파일을 추천할까요?</h2>
        <p>
          한국어 메모를 보고 관련 코드 파일 하나를 추천합니다. A·B·C는 이미 학습에 사용했습니다. 아래는 같은
          추천기로 미리 받은 결과를 검토하는 작업입니다.
        </p>
        <div className="bp-row">
          학습 문서 <b>A · pay　B · retry　C · queue</b>
        </div>
        <p>
          팀 위키와 팀 코드만 허용됐습니다. 학습에 쓰지 않은 허용 원본을 빠짐없이 한 번씩 평가하세요. 문서당
          입력 6토큰은 실습용 가정입니다.
        </p>
        <div className="cl-candidates">
          {candidates.map((d) => (
            <label key={d.id}>
              {stage === 3 && ids && (
                <input
                  type="checkbox"
                  checked={draft.includes(d.id)}
                  onChange={() =>
                    update({
                      draft: candidates
                        .map((c) => c.id)
                        .filter((id) => (id === d.id ? !draft.includes(id) : draft.includes(id))),
                      retry: undefined,
                      decision: undefined,
                      transfer: undefined,
                    })
                  }
                />
              )}
              <span>
                {d.id} · {d.text}
                <small>
                  {d.source} · 원본 {d.original}
                </small>
              </span>
            </label>
          ))}
        </div>
        {stage === 0 ? (
          first === undefined ? (
            <>
              <h2>새 문서의 적중률을 예상하세요</h2>
              <Choices
                label="예상"
                items={forecasts}
                value={forecast}
                change={(i) => update({ forecast: i })}
              />
              {forecast !== undefined && (
                <>
                  <p>어떤 기준으로 평가표를 구성할까요?</p>
                  <Choices label="첫 평가 기준" items={strategies} change={(i) => update({ first: i })} />
                </>
              )}
            </>
          ) : (
            <>
              <Score ids={ids!} title="첫 평가" reveal={false} />
              <h2>이 점수를 해석할 때 무엇을 확인해야 할까요?</h2>
              <Choices label="원인 예상" items={causes} value={cause} change={(i) => update({ cause: i })} />
              {cause !== undefined && <p>수집한 원문에서 출처와 원본 번호를 확인해 첫 평가를 검토하세요.</p>}
            </>
          )
        ) : !ids || first === undefined || cause === undefined || !before ? (
          <a href="#lab/clean">첫 평가부터 시작하기</a>
        ) : (
          <>
            <p>
              첫 예상 · {forecasts[forecast!]}　/　{causes[cause]} ·{' '}
              {cause === first ? '구성 예상 일치' : '첫 구성을 다시 확인하세요.'}
            </p>
            <p>
              위에서 평가에 쓸 문서를 직접 선택하세요. 처음 고른 목록에서 시작합니다. 개발 화면의 필터는
              자동으로 적용되지 않습니다.
            </p>
            <button
              className="mission-next"
              disabled={!draft.length}
              onClick={() => update({ retry: draft })}
            >
              같은 추천기로 비교하기 · {draft.length}건
            </button>
            {retry && after && (
              <>
                <div className="bp-compare cl-compare">
                  <Score ids={ids} title="첫 평가" reveal />
                  <Score ids={retry} title="재구성" reveal />
                </div>
                <div className="j-output">
                  {after.pass
                    ? forecast === 2
                      ? '판단을 보류했습니다. 독립된 원본은 두 건뿐입니다.'
                      : forecast === 1
                        ? '예상대로 새 원본 두 건의 적중률은 50%입니다.'
                        : '새 원본 두 건의 적중률은 50%로, 처음 예상한 80%에 못 미칩니다.'
                    : '출처와 원본 구성이 맞을 때만 처음 예상한 적중률과 비교할 수 있습니다.'}
                </div>
                <h2>
                  평가 구성{' '}
                  {after.errors === before.errors ? '유지' : after.errors < before.errors ? '개선' : '악화'} ·
                  오류 {before.errors} → {after.errors}건
                </h2>
                <p>
                  제외할 행을 넣거나 필수 원본을 빼면 각각 오류 한 건입니다. 같은 모델에서 평가 대상만
                  바뀌었으므로 적중률 차이를 모델 성능 변화로 해석하지 마세요.
                </p>
                <Choices
                  label="평가표 결정"
                  items={decisions}
                  value={decision}
                  change={(i) => update({ decision: i })}
                />
                {decision !== undefined && (
                  <>
                    <p>
                      {decision === 2
                        ? '평가를 보류하고 출처 대장과 원본 목록을 전달합니다.'
                        : (decision === 0 ? before : after).pass
                          ? '허용된 새 원본 G와 H에서 1/2건을 맞혔습니다. 두 건으로 일반화 성능을 확정하기 어렵습니다.'
                          : '이 평가표는 채택할 수 없습니다. 학습 원본의 사본과 미확인 출처를 빼고 새 원본을 모두 포함하세요.'}
                    </p>
                    <h2>새 업무 · 번역된 고객 도움말</h2>
                    <p>
                      학습에 사용한 도움말을 영어로 번역한 J와, 독립적으로 작성한 K가 있습니다. 둘 다 허용된
                      출처이고 번역 이력으로 J의 원본을 확인했습니다.
                    </p>
                    <Choices
                      label="도움말 평가"
                      items={[
                        '언어가 다르므로 J와 K 모두 평가',
                        '번역본 J를 빼고 K만 평가',
                        '비교 보류 · 새 원본 추가 요청',
                      ]}
                      value={transfer}
                      change={(i) => update({ transfer: i })}
                    />
                    {transfer !== undefined && (
                      <div className="j-output">
                        {
                          [
                            'J는 학습 자료와 같은 원본이므로 제외하세요.',
                            'K만 독립된 원본입니다.',
                            '독립된 원본이 적어 평가를 보류했습니다.',
                          ][transfer]
                        }{' '}
                        한 건의 결과로 전체 도움말 품질을 판단할 수 없습니다.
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
