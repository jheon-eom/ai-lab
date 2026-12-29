import { Fragment, useState, type CSSProperties } from 'react'
import { Choices } from './Choices'
import { SourceFile } from './SourceFile'
import { bundles, decisions, evaluate, fmtMask as fmt, maskFile, maskRun } from './maskData'
import './backprop.css'
import './mask.css'

export type MaskState = {
  first?: number
  cause?: number
  initialDecision?: number
  consulted?: boolean
  row?: number
  mode?: number
  normal?: number
  retry?: number
  decision?: number
  transfer?: number
}
const causes = [
  '지표만으로 충분히 예측했다',
  '예측 시각 뒤의 자료가 정답을 알려 줬다',
  '예측 시점에 보이던 지표만으로 놓친 사건이 있다',
]
const unseen = evaluate(0).rows[4]
const word = (delay: boolean) => (delay ? '지연' : '정상')
function Score({ bundle, title, reveal }: { bundle: number; title: string; reveal: boolean }) {
  const { hits, rows, tokens, leak } = evaluate(bundle)
  return (
    <article className="j-surface">
      <small>
        {title} · {bundles[bundle]}
      </small>
      <h2>
        {hits}/4건 적중 · 건당 {tokens}토큰
      </h2>
      {rows.slice(0, 4).map((c) => (
        <div className="bp-row" key={c.id}>
          <span>
            {c.id} · {c.latency}ms
            {bundle === 1
              ? ' · 보고 ' + word(c.delay)
              : bundle === 2
                ? ' · 경보 ' + (c.alert ? '있음' : '없음')
                : ''}
          </span>
          <b>
            예측 {word(c.prediction)} / 실제 {word(c.delay)}
          </b>
        </div>
      ))}
      {reveal && (
        <p>{leak ? '미래 정보 포함 · 배포 평가에서 제외' : '시점 준수 · C의 지연을 놓쳐 배포 기준 미달'}</p>
      )}
    </article>
  )
}
function Matrix({ run, choose }: { run: ReturnType<typeof maskRun>; choose: (i: number) => void }) {
  const { row, open, tokens, weights, output, future } = run
  return (
    <section className="j-surface bp-review">
      <small>결제 응답 상태 {tokens[3]}　/　가로는 참조 위치, 세로는 질문 위치</small>
      <h2>‘상태’에서 다음 단어를 예측하세요</h2>
      <p>
        왼쪽에서 질문 행을 고르세요. 각 칸은 그 행이 해당 단어에 주는 가중치입니다. 빗금은 차단한 미래, 주황
        점선은 열려 있는 미래입니다.
      </p>
      <div className="mask-grid" role="group" aria-label="질문 행별 참조 가중치">
        <b>질문 ↓</b>
        {tokens.map((t) => (
          <b key={t}>{t}</b>
        ))}
        {weights.map((xs, i) => (
          <Fragment key={i}>
            <button aria-pressed={row === i} onClick={() => choose(i)}>
              {i + 1} · {tokens[i]}
            </button>
            {xs.map((w, j) => (
              <span
                key={j}
                role="img"
                className="mask-cell"
                data-future={open && j > i}
                data-blocked={!open && j > i}
                style={{ '--weight': w * 26 + '%' } as CSSProperties}
                aria-label={tokens[i] + '에서 ' + tokens[j] + ' ' + fmt(w)}
              >
                {w.toFixed(2)}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
      <div aria-live="polite">
        <div className="bp-row">
          {row + 1}행 · {tokens[row]}
          <b>미래 가중치 합 {fmt(future)}</b>
        </div>
        <div className="bp-row">
          Softmax 직전 점수 <b>{run.masked[row].map((n) => (Number.isFinite(n) ? n : '−∞')).join(' · ')}</b>
        </div>
        <div className="bp-row">
          가중치 합 {fmt(weights[row].reduce((sum, n) => sum + n, 0))}
          <b>값 V · {run.values.join(' · ')}</b>
        </div>
        <p>
          {row === 3
            ? '마지막 행에는 미래가 없습니다. 3행을 선택해 정답을 가려 보세요.'
            : open
              ? '미래 단어를 읽고 있습니다. 마지막 단어를 바꿔 출력이 움직이는지 보세요.'
              : '현재와 앞쪽만 읽습니다. 마지막 단어를 바꿔도 이 행의 출력은 같습니다.'}
        </p>
        <div className="j-output">
          가중합 {fmt(output[row])}
          {row === 2 ? ' · 예측 ' + word(output[row] > 0) + ' / 정답 ' + tokens[3] : ''}
        </div>
        <p>
          {row === 2
            ? open
              ? '다음 단어를 이미 읽은 결과라 적중해도 예측 성능으로 쓸 수 없습니다.'
              : '정답을 가렸습니다. 틀린 예측도 그대로 채점하세요.'
            : '다음 단어 판정은 3행에서만 합니다.'}{' '}
          이 예제에서는 3행의 가중합이 양수면 지연, 아니면 정상입니다.
        </p>
      </div>
    </section>
  )
}
export default function Mask({
  stage,
  state,
  update,
  restart,
}: {
  stage: number
  state: MaskState
  update: (s: MaskState) => void
  restart: () => void
}) {
  const [selected, inspect] = useState<number | null>(null)
  const { first, cause, initialDecision, row = 2, mode = 0, normal = 0, retry, decision, transfer } = state
  const run = maskRun(row, mode === 0, !!normal)
  const record = first !== undefined && (
    <details className="mission">
      <summary>장애 예측 기록 · {bundles[first]}</summary>
      <p>
        {state.consulted ? '이론 참고 · ' : ''}첫 평가 {evaluate(first).hits}/4건　
        {initialDecision !== undefined && decisions[initialDecision]}
      </p>
      {cause !== undefined && <p>원인 예상 · {causes[cause]}</p>}
      {retry !== undefined && (
        <p>
          재도전 · {bundles[retry]} · {evaluate(retry).hits}/4건　
          {decision !== undefined && decisions[decision]}
        </p>
      )}
      <button onClick={restart}>인과 마스크만 다시 시작</button>
    </details>
  )
  if (stage === 1 || stage === 2)
    return (
      <>
        <Choices
          label="미래 위치"
          items={['마스크 해제', '인과 마스크 적용']}
          value={mode}
          change={(i) => update({ mode: i })}
        />
        <Choices
          label="마지막 단어"
          items={['정답 지연', '정답 정상']}
          value={normal}
          change={(i) => update({ normal: i })}
        />
        <Matrix run={run} choose={(i) => update({ row: i })} />
        {stage === 2 && (
          <div className="j-ide">
            <aside>
              <small>▾　MY-AI</small>
              <button aria-pressed="true" onClick={() => inspect(null)}>
                mask.py<span className="j-role">미래 위치 차단</span>
              </button>
            </aside>
            <section className="j-editor">
              <SourceFile
                file={maskFile(run)}
                selected={selected}
                inspect={inspect}
                highlighted={[6, 7, 8, 9]}
              />
              <section className="j-shell">
                <small>터미널 출력 예시 · {row + 1}행</small>
                <code>$ python mask.py</code>
                <div className="j-output" role="status">
                  {fmt(run.output[row])}
                </div>
              </section>
            </section>
          </div>
        )}
        {record}
      </>
    )
  const ready = first !== undefined && cause !== undefined && initialDecision !== undefined
  const a = first !== undefined ? evaluate(first) : undefined,
    b = retry !== undefined ? evaluate(retry) : undefined
  return (
    <>
      <section className="j-surface bp-review">
        <small>운영팀　/　가상 결제 장애 네 건 · A–D</small>
        <h2>09:00에 5분 뒤의 결제 지연을 예측하세요</h2>
        <p>
          배포 기준은 09:00까지 알 수 있는 자료로 네 건을 모두 맞히는 것입니다. 입력은 건당 10토큰 이내입니다.
          토큰 수는 실습용 가정입니다.
        </p>
        <p>
          도우미는 사후 보고가 있으면 그 결과를, 경보가 있으면 발령 여부를 따릅니다. 지표만 주면 응답 시간이
          300ms 이상일 때 지연을 예측합니다.
        </p>
        {stage === 0 ? (
          <>
            {first === undefined ? (
              <Choices label="첫 평가 입력" items={bundles} change={(i) => update({ first: i })} />
            ) : (
              <>
                <Score title="첫 평가" bundle={first} reveal={false} />
                <h2>이 점수로 배포할까요?</h2>
                <Choices
                  label="첫 판단"
                  items={decisions}
                  value={initialDecision}
                  change={(i) => update({ initialDecision: i })}
                />
                <p>점수가 나온 원인을 예상하세요.</p>
                <Choices
                  label="원인 예상"
                  items={causes}
                  value={cause}
                  change={(i) => update({ cause: i })}
                />
                {ready && (
                  <p>
                    메모장의 다음 단어 예측부터 살펴보겠습니다. 정답을 미리 볼 수 있을 때 점수가 어떻게
                    달라질까요?
                  </p>
                )}
              </>
            )}
          </>
        ) : !ready || !a ? (
          <a href="#lab/mask">첫 장애 평가부터 시작하기</a>
        ) : (
          <>
            <p>
              첫 예상 · {causes[cause]}　/　{cause === (a.leak ? 1 : 2) ? '예상 일치' : '다시 확인'} ·{' '}
              {a.leak ? '09:00 뒤의 자료를 읽었습니다.' : 'C의 210ms는 기준보다 낮습니다.'}
            </p>
            <p>
              인과 마스크는 뒤쪽 위치만 가립니다. 앞쪽에 붙여 넣은 사후 보고는 읽을 수 있습니다. 도우미의
              규칙은 그대로 두고 같은 네 사건의 입력을 다시 고르세요.
            </p>
            <Choices
              label="재평가 입력"
              items={bundles}
              value={retry}
              change={(i) => update({ retry: i, decision: undefined, transfer: undefined })}
            />
            {retry !== undefined && b && (
              <>
                <div className="bp-compare">
                  <Score title="첫 평가" bundle={first} reveal />
                  <Score title="재도전" bundle={retry} reveal />
                </div>
                <h2>
                  표면 점수 {b.hits === a.hits ? '유지' : b.hits > a.hits ? '상승' : '하락'} · {a.hits} →{' '}
                  {b.hits}건
                </h2>
                <p>
                  {a.leak || b.leak
                    ? '미래 자료가 섞인 점수는 성능 비교에서 제외합니다.'
                    : '같은 시점의 입력을 유지했습니다.'}{' '}
                  {b.leak ? '입력 시각을 다시 확인하세요.' : '시간 조건을 지켜도 C는 놓칩니다.'}
                </p>
                <Choices
                  label="최종 판단"
                  items={decisions}
                  value={decision}
                  change={(i) => update({ decision: i })}
                />
                {decision !== undefined && (
                  <>
                    <h2>
                      처음 보는 사건 {unseen.id} · 09:00 응답 {unseen.latency}ms
                    </h2>
                    <p>
                      실시간에는 지표만 있습니다. 도우미의 예측은 {word(unseen.prediction)}, 09:05의 실제
                      결과는 {word(unseen.delay)}입니다.
                    </p>
                    <div className="bp-row">
                      첫 판단 · {decisions[initialDecision]}
                      <b>{initialDecision === 0 ? '경보 누락' : '운영자 확인 대상'}</b>
                    </div>
                    <div className="bp-row">
                      최종 판단 · {decisions[decision]}
                      <b>{decision === 0 ? '경보 누락' : '운영자 확인 대상'}</b>
                    </div>
                    <p>
                      {decision === 0
                        ? b.eligible
                          ? '배포 조건을 충족했습니다.'
                          : '배포 조건을 충족하지 못했습니다.'
                        : '자동 배포를 보류했습니다.'}{' '}
                      인계해도 발견이 보장되지는 않습니다.
                    </p>
                    <h2>새 업무 · 상담 접수 시점에 담당 팀 고르기</h2>
                    <p>
                      종료 후 기록한 해결 팀을 입력에 붙이면 기존 3건을 모두 맞힙니다. 접수 본문만 쓰면 기존
                      2건을 맞힙니다. 새 문의는 어느 자료로 평가할까요?
                    </p>
                    <Choices
                      label="상담 평가"
                      items={['해결 팀까지 입력', '접수 본문만 입력', '자동 배정 중단 · 담당자 검토']}
                      value={transfer}
                      change={(i) => update({ transfer: i })}
                    />
                    {transfer !== undefined && (
                      <div className="j-output">
                        {
                          [
                            '해결 팀은 접수 시점에 없습니다. 3/3은 제외하세요.',
                            '해결 팀은 채점에만 사용했습니다.',
                            '자동화를 보류하고 접수 본문으로 별도 검증합니다.',
                          ][transfer]
                        }{' '}
                        새 문의 세 건의 실제 담당 팀은 결제·배송·배송, 본문만 본 예측은 결제·배송·결제입니다.
                        유효한 점수는 2/3입니다.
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
