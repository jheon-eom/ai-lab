import { workflow as decisions } from './story/decisions'
import { rules } from './study/features'
import { experiments, configuration } from './traces'
import { briefs } from './traces/briefs'
import { TraceLab, Replay } from './traces/TraceLab'
import { compareRuns, evidence, variations } from './workshopReview'
import { chosenRun, type RecordState } from './workshopState'
import { useState } from 'react'
import { Choices } from './Choices'
import { SourceFile } from './SourceFile'
import { corpus, encode, plans, assessBatch } from './bpeData'
import { strategies } from './cleanData'
import type { CleanState } from './Clean'
import type { BpeState } from './Bpe'
import { CommuteRecap, type Mission } from './Mission'
import { workshops, type Workshop as Lab } from './workshops'
import './backprop.css'
import './workshop.css'

function PreviousWork({ mission, orders }: { mission: Mission; orders?: RecordState }) {
  const tools = workshops.find((l) => l.id === 'tools')
  const slot = orders && chosenRun(orders)
  return (
    <details>
      <summary>출근길과 주문 분석 · 이전 실습 기록</summary>
      <CommuteRecap mission={mission} />
      {tools && orders?.decision !== undefined && slot !== undefined ? (
        <Run lab={tools} slot={slot} label={'주문 분석 · ' + decisions[orders.decision]} />
      ) : (
        <p>주문 분석 기록이 없습니다. 아래 예시로 시작할 수 있습니다.</p>
      )}
      <p>
        이번 실습에서는 두 업무를 고정된 입력으로 다시 비교합니다. 출근길에는 예보 출처를, 주문에는 환불 20만
        원을 뺀 합계를 확인하세요.
      </p>
    </details>
  )
}

function difference(n: number) {
  return n > 0 ? '+' + n : String(n).replace('-', '−')
}
function Comparison({ lab, first, retry }: { lab: Lab; first: number; retry: number }) {
  const same = first === retry
  const rows = compareRuns(lab, first, retry)
  return (
    <>
      <h3>같은 조건에서 한 가지씩 바꾼 결과</h3>
      {same && <p>첫 사용법을 유지했습니다. 시스템의 효과만 비교합니다.</p>}
      <div className="wr-grid wr-compare">
        <Run lab={lab} slot={first} label="첫 시도" />
        {!same && <Run lab={lab} slot={retry} label="사용법만 변경" />}
        <Run lab={lab} slot={first + 2} label="시스템만 변경" />
        {!same && <Run lab={lab} slot={retry + 2} label="둘 다 변경" />}
      </div>
      <div className="wr-deltas">
        {(same ? [rows[1]] : rows).map(({ label, quality, cost, tokens, delay }) => (
          <div key={label}>
            <span>{label}</span>
            <b>
              {quality === 0 ? '품질 유지' : quality > 0 ? '품질 개선' : '품질 악화'}{' '}
              {quality !== 0 && difference(quality)}
            </b>
            <span>
              {difference(tokens)}토큰 · 비용 {difference(cost)}점
              {delay !== undefined && ' · ' + difference(delay) + 'ms'}
            </span>
          </div>
        ))}
      </div>
    </>
  )
}
function Timing({ lab, slot }: { lab: Lab; slot: number }) {
  const limit = lab.latency
  return limit ? (
    <p>
      {limit.label} {limit.ms[slot]}ms · {limit.ms[slot] > limit.max ? '지연 목표 초과' : '지연 목표 충족'}
    </p>
  ) : null
}
function Run({ lab, slot, label }: { lab: Lab; slot: number; label: string }) {
  const [passed, tokens, cost, outcome] = lab.runs[slot]
  return (
    <article className="wr-run">
      <small>
        {label} · {lab.versions[Math.floor(slot / 2)]}
      </small>
      <h3>{lab.choices[slot % 2]}</h3>
      <div>
        <strong>
          {evidence[lab.id].metric} {passed} / {lab.target}
        </strong>
        　{tokens}토큰 · {cost}점
      </div>
      <p>{outcome}</p>
      <Timing lab={lab} slot={slot} />
    </article>
  )
}
function Batch({ s, update }: { s: RecordState; update: (p: RecordState) => void }) {
  const ids = encode(corpus[s.doc ?? 0])
  const shifted = s.edits?.[0]
  const docs = s.edits?.[1] ? 3 : 2
  const epochs = s.edits?.[2] ? 1 : 2
  return (
    <div className="wr-run">
      <h3>학습 문서 · 첫 다섯 위치</h3>
      <Choices label="문서" items={['A', 'B', 'C']} value={s.doc ?? 0} change={(doc) => update({ doc })} />
      <p>{corpus[s.doc ?? 0]}</p>
      <div className="wr-grid">
        {ids.slice(0, 5).map((id, i) => (
          <div key={i}>
            <small>위치 {i + 1}</small>
            <br />
            {id} → {ids[i + Number(!!shifted)]}
          </div>
        ))}
      </div>
      <p>
        입력 {ids.length - 1}개 · 정답 {ids.length - 1}개 ·{' '}
        {[...Array(epochs)].map(() => (docs === 2 ? '[A B]' : '[A B] [C]')).join(' → ')}
      </p>
      <b>
        {docs * epochs}건 처리 · {epochs * Math.ceil(docs / 2)}회 갱신 · {shifted ? docs : 0}/3건 정렬 ·{' '}
        {docs === 3 ? epochs + '에포크' : 'C 누락 · 전체 순회 미완료'}
      </b>
    </div>
  )
}
export default function Workshop({
  lab,
  step,
  s,
  update,
  clean,
  bpe,
  mission,
  orders,
}: {
  lab: Lab
  step: number
  s: RecordState
  update: (p: RecordState) => void
  clean: CleanState
  bpe: BpeState
  mission: Mission
  orders?: RecordState
}) {
  const [selected, inspect] = useState<number | null>(null)
  const exp = experiments[lab.id]
  const { first, cause, retry, decision, transfer, feature = exp.feature, edits = {}, usage = {} } = s
  const [name, , , meaning, failure, success] = lab.trials[feature]
  const lines = lab.trials.map(([topic, before, after, why, bad, good], i) => ({
    text: edits[i] ? after : before,
    meaning: topic + ' · ' + why,
    example: edits[i] ? good : bad,
    why: '검증 기준 · ' + rules[topic][0] + '\n' + rules[topic][1],
    contrast:
      (edits[i] ? '기준 코드 · ' : '변경 코드 · ') +
      (edits[i] ? before : after) +
      '\n→ ' +
      (edits[i] ? bad : good),
  }))
  const choose = (n: number) => update({ feature: n })
  const [, a, b, ra, rb] = lab.transfer
  const variation = variations[lab.id]
  const brief = briefs[lab.id]
  const prior =
    first === undefined ? null : (
      <Run lab={lab} slot={first} label={s.consulted ? '첫 시도 · 이론 참고' : '첫 시도'} />
    )
  const canCompare = first !== undefined && retry !== undefined
  const chosenSlot = chosenRun(s)
  const chosen = chosenSlot === undefined ? undefined : lab.runs[chosenSlot]

  const objective = (
    <div className="wr-objective">
      <h2>{lab.brief}</h2>
      <p>{lab.limit}</p>
    </div>
  )
  if (step === 2) return <TraceLab lab={lab} s={s} update={update} />
  return (
    <section className="j-surface bp-review wr">
      <small>
        교육용 실행 기록 · {lab.label} ·{' '}
        {lab.id === 'sequence' ? '모델 호출 없이 학습 자료만 계산' : '토큰은 입력과 출력의 합계'}
      </small>
      {(step === 1 || step === 3) && objective}
      {step === 4 && <p>이전 업무에서 내린 판단을 확인한 뒤, 위의 새 조건에서도 같은 방식을 쓸 수 있는지 결정하세요.</p>}
      {lab.id === 'sequence' && (
        <details>
          <summary>9장 · 정제와 토큰화 기록</summary>
          <p>
            평가 자료 · {clean.first === undefined ? '기록 없음' : strategies[clean.first]} →{' '}
            {clean.retry?.join(' · ') ?? '미선택'}
          </p>
          {[bpe.first, bpe.retry].map((v, i) => (
            <p key={i}>
              {i ? '재도전' : '첫 묶음'} ·{' '}
              {v === undefined ? '기록 없음' : plans[v] + ' · 전달 ' + assessBatch(v).delivered + '/3'}
            </p>
          ))}
        </details>
      )}
      {lab.id === 'deploy' && <PreviousWork mission={mission} orders={orders} />}
      {step === 0 && (
        <>
          <article className="wr-run">
            <h3>{brief.source}</h3>
            {brief.records.map(([source, text]) => (
              <div className="tr-record" key={source}>
                <b>{source}</b>
                <span>{text}</span>
              </div>
            ))}
          </article>
          <h3>{brief.question}</h3>
          <Choices
            label="결과 예상"
            items={brief.predictions}
            value={s.prediction}
            change={(prediction) =>
              update({
                prediction,
                first: undefined,
                cause: undefined,
                diagnosis: undefined,
                retry: undefined,
                decision: undefined,
                transfer: undefined,
              })
            }
          />
          {s.prediction !== undefined && (
            <>
              {objective}
              <h3>어떤 방식으로 시작할까요?</h3>
              <Choices
                label="첫 방식"
                items={lab.choices}
                value={first}
                change={(v) =>
                  update({
                    first: v,
                    usage: undefined,
                    traceMethod: undefined,
                    pinned: undefined,
                    diagnosis: undefined,
                    cursor: 0,
                    cause: undefined,
                    retry: undefined,
                    decision: undefined,
                    transfer: undefined,
                  })
                }
              />
            </>
          )}
          {prior && (
            <>
              {prior}
              <div className="j-output">
                <b>{s.prediction === brief.answer ? '예상 일치' : '예상과 다른 점'}</b>　{brief.explanation}
              </div>
              <h3>먼저 확인할 원인을 고르세요</h3>
              <Choices
                label="원인 예상"
                items={lab.causes}
                value={cause}
                change={(v) => update({ cause: v })}
              />
            </>
          )}
        </>
      )}
      {step === 1 && (
        <>
          <h3>
            탐색기 · {lab.id}_rules.py · {lab.label} 처리 규칙
          </h3>
          <p>
            다음 실행에 쓰는 코드 · <strong>{lab.trials[exp.feature][0]} / {edits[exp.feature] ? '변경 적용' : '기준 코드'}</strong>
            {feature === exp.feature
              ? ' · 다른 기능은 이 비교를 마친 뒤 하나씩 살펴보세요.'
              : ' · 현재 살펴보는 기능은 별도 예시이며 다음 실행에 영향을 주지 않습니다.'}
          </p>
          <Choices
            label="기능"
            items={lab.trials.map(([t]) => t)}
            value={feature}
            change={(n) => {
              choose(n)
              inspect(null)
            }}
          />
          <div className="wr-run">
            <h3>{name}</h3>
            <p>{meaning}</p>
            <code>{lines[feature].text}</code>
            <Choices
              label="코드 버전"
              items={['기준 코드', '변경 적용']}
              value={edits[feature] ?? 0}
              change={(v) =>
                update({
                  edits: { ...edits, [feature]: v },
                  usage: undefined,
                  diagnosis: undefined,
                  retry: undefined,
                  decision: undefined,
                  transfer: undefined,
                  cursor: 0,
                })
              }
            />
            <div className="j-output" role="status">
              {edits[feature] ? success : failure}
            </div>
          </div>
          {feature === exp.feature && (
            <p className="tr-preview">지금 설정으로 실행하면 · {exp.run(configuration(lab.id, s)).summary}</p>
          )}
          {lab.id === 'sequence' && <Batch s={s} update={update} />}
          <SourceFile
            file={{
              name: lab.id + '_rules.py',
              independent: true,
              role: lab.title,
              description:
                '각 행은 준비된 입력과 보조 함수를 쓰는 독립 예시입니다. 위에서 아래로 이어 실행하지 않습니다. ' +
                lab.trials[exp.feature][0] +
                ' 설정은 ' +
                lab.id +
                '_trace.py의 입력이 되고, 나머지 기능은 재도전에서 개별 비교합니다.',
              lines,
            }}
            selected={selected}
            highlighted={[feature + 1]}
            inspect={(n) => {
              inspect(n)
              if (n) choose(n - 1)
            }}
          />
          <p>
            각 행을 선택해 설정을 바꿀 수 있습니다. 다음 단계에서는 선택한 코드로 핵심 기능의 입력과 중간값을
            추적합니다.
          </p>
        </>
      )}
      {step === 3 && first === undefined && <a href={'#lab/' + lab.id}>첫 시도 기록 만들기</a>}
      {step === 3 && first !== undefined && (
        <>
          {cause !== undefined && <p>원인 예상 · {lab.causes[cause]}</p>}
          {s.prediction !== undefined && (
            <p>
              처음 예상한 답 · {brief.predictions[s.prediction]}　/　{brief.explanation}
            </p>
          )}
          {!canCompare && prior}
          <h3>같은 업무에 다시 적용할 방식</h3>
          <Choices
            label="재도전"
            items={lab.choices}
            value={retry}
            change={(v) => update({ retry: v, decision: undefined, transfer: undefined })}
          />
          {canCompare && (
            <>
              <Replay lab={lab} s={s} />
              <p>
                아래 기준 실험은 처음 주어진 업무 조건을 사용합니다. 위에서 바꾼 추가 조건은 별도로
                비교합니다.
              </p>
              <Comparison lab={lab} first={first} retry={retry} />
              {cause !== undefined && (
                <div className="j-output">
                  <strong>예상과 대조하기 · {lab.causes[cause]}</strong>
                  <p>{evidence[lab.id].checks[cause]}</p>
                </div>
              )}
              <h3>기능별 운영 방식 시험하기</h3>
              <p>
                <strong>{lab.trials[exp.feature][0]}</strong>의 운영 버전을 바꾸면 추적 조건으로 다시
                계산합니다. 다른 기능의 개별 예시는 위 기준 실험과 분리됩니다.
              </p>
              <Choices
                label="운영 기능"
                items={lab.trials.map((t) => t[0])}
                value={feature}
                change={choose}
              />
              <p>개발 단계에서 고른 코드 · {edits[feature] ? '변경 적용' : '기준 코드'}</p>
              <Choices
                label="운영 버전"
                items={['기존 방식 사용', '변경 방식 사용']}
                value={usage[feature]}
                change={(v) =>
                  update({
                    usage: { ...usage, [feature]: v },
                    ...(feature === exp.feature
                      ? { decision: undefined, transfer: undefined, variation: undefined }
                      : {}),
                  })
                }
              />
              <p role="status">
                {name} ·{' '}
                {usage[feature] === undefined
                  ? '두 방식의 개별 기록을 확인하세요.'
                  : usage[feature]
                    ? success
                    : failure}
              </p>
              {feature === exp.feature && usage[feature] !== undefined && (
                <p className="tr-preview">
                  추적 입력에 적용한 결과 ·{' '}
                  {exp.run({ ...configuration(lab.id, s), method: retry, fixed: !!usage[feature] }).summary}
                </p>
              )}
              <h3 data-judgment>처리 결과와 비용을 보고 선택하세요</h3>
              <Choices
                label="도입 판단"
                items={first === retry ? decisions.slice(0, 4) : decisions}
                value={decision}
                change={(v) => update({ decision: v, transfer: undefined })}
              />
            </>
          )}
        </>
      )}
      {step === 4 && (
        <>
          {first === undefined ? (
            <a href={'#lab/' + lab.id}>첫 시도 기록 만들기</a>
          ) : decision === undefined ? (
            <a href={'#lab/' + lab.id + '-compare'}>비교 기록 만들기</a>
          ) : (
            <>
              {chosen && chosenSlot !== undefined && (
                <article className="wr-run">
                  <h3>
                    {lab.id === 'deploy' ? '배포 판단 보고서' : '선택 근거'} · {decisions[decision]}
                  </h3>
                  <p>
                    {decision === 3 ? '보류한 후보' : '검토 대상'} · {lab.choices[chosenSlot % 2]} ·{' '}
                    {lab.versions[Math.floor(chosenSlot / 2)]}
                  </p>
                  <strong>
                    {evidence[lab.id].metric} {chosen[0]}/{lab.target} · {chosen[1]}토큰 · 비용 {chosen[2]}점
                  </strong>
                  <p>{chosen[3]}</p>
                  <Timing lab={lab} slot={chosenSlot} />
                  <p>
                    {chosen[0] < lab.target ||
                    (lab.latency && lab.latency.ms[chosenSlot] > lab.latency.max) ||
                    (lab.id === 'deploy' && chosen[2] > 30)
                      ? '목표 미달입니다. 실패한 항목은 자동화에서 제외하고 담당자에게 넘기세요.'
                      : '표시된 항목은 충족했습니다. 실제 도입 전에는 예외 사례와 운영 한도를 별도로 확인하세요.'}
                  </p>
                  {lab.id === 'deploy' && (
                    <p>
                      복구 기준 · 예보 출처가 없거나 순매출 검산이 실패하면 게시를 멈추고 직전 검증 버전으로
                      돌아갑니다.
                    </p>
                  )}
                </article>
              )}
              {chosenSlot !== undefined && <Replay lab={lab} s={s} slot={chosenSlot} />}
              <h3>새 업무에서 선택할 방식</h3>
              <Choices
                label="응용"
                items={[a, b]}
                value={transfer}
                change={(v) => update({ transfer: v, variation: undefined })}
              />
              {transfer !== undefined && (
                <>
                  <div role="status" className="j-output">
                    {transfer ? rb : ra}
                  </div>
                  <article className="wr-run">
                    <small>조건 하나 바꿔 보기 · 별도 가정</small>
                    <h3>{variation.question}</h3>
                    <Choices
                      label="추가 조건"
                      items={variation.options}
                      value={s.variation}
                      change={(v) => update({ variation: v })}
                    />
                    {s.variation !== undefined && (
                      <p role="status" className="wr-variation">
                        {variation.explain(s.variation)}
                      </p>
                    )}
                  </article>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}
