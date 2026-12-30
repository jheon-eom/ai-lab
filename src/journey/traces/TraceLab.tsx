import { useState } from 'react'
import { Choices } from '../Choices'
import { SourceFile } from '../SourceFile'
import type { Workshop } from '../workshops'
import type { RecordState } from '../workshopState'
import { experiments, configuration, replay } from './index'
import type { Trace, Id } from './model'
import './trace.css'

function Diagram({
  id,
  run,
  index,
  select,
}: {
  id: Id
  run: Trace
  index: number
  select: (n: number) => void
}) {
  const { frames, plot } = run
  if (plot?.type === 'checks')
    return (
      <div className="tr-check">
        <small>검증 기준별 결과 · 행을 선택해 근거를 확인하세요.</small>
        <div>
          <span />
          {plot.names.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        {plot.values.map((checks, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => select(i)}>
            <span>{frames[i].label}</span>
            {checks.map((ok, k) => (
              <span key={k} data-ok={ok}>
                {ok ? '✓ 예' : '× 아니요'}
              </span>
            ))}
          </button>
        ))}
      </div>
    )
  if (plot?.type === 'budget') {
    const sum = plot.parts.reduce((acc, [, n]) => acc + n, 0)
    return (
      <div className="tr-budget">
        <small>
          문맥 사용량 {sum} / {plot.limit}토큰
        </small>
        <div aria-hidden="true">
          {plot.parts.map(([label, n]) => (
            <i key={label} style={{ width: (n / Math.max(sum, plot.limit)) * 100 + '%' }} />
          ))}
        </div>
        {plot.parts.map(([label, n]) => (
          <span key={label}>
            {label} {n}
          </span>
        ))}
        {sum > plot.limit && <strong>초과 {sum - plot.limit}</strong>}
      </div>
    )
  }
  if (plot?.type === 'bars' || plot?.type === 'time') {
    const intervals = plot.type === 'time' ? plot.intervals : plot.amounts.map((x) => [0, x])
    const max = plot.type === 'time' ? Math.max(...intervals.map(([, b]) => b), plot.threshold) : plot.max
    return (
      <div className="tr-time">
        <small>
          {plot.type === 'bars'
            ? plot.name
            : id === 'serve'
              ? '막대 앞 여백은 대기 시간, 막대는 생성 시간입니다.'
              : '점은 생성 시각, 선은 전송을 기다린 시간입니다.'}{' '}
          · 0~{max}
          {plot.type === 'bars' ? plot.unit : 'ms'}
        </small>
        {frames.map((f, i) => (
          <button key={f.label} aria-pressed={i === index} onClick={() => select(i)}>
            <span>{f.label}</span>
            <span className="tr-lane">
              <i
                style={{
                  left: (intervals[i][0] / max) * 100 + '%',
                  width: ((intervals[i][1] - intervals[i][0]) / max) * 100 + '%',
                }}
              />
              {plot.threshold && <em style={{ left: (plot.threshold / max) * 100 + '%' }} />}
            </span>
            <span>
              {intervals[i][1]}
              {plot.type === 'bars' ? plot.unit : 'ms'}
            </span>
          </button>
        ))}
        {plot.type === 'time' && (
          <small>점선 · {id === 'serve' ? '지연 목표 500ms' : '첫 표시 목표 300ms'}</small>
        )}
      </div>
    )
  }
  if (id === 'chat' || id === 'sequence')
    return (
      <div className="tr-tokens">
        {frames.map((f, i) => (
          <button key={f.label} aria-pressed={i === index} onClick={() => select(i)} data-alert={f.warning}>
            <small>{f.label}</small>
            <b>{id === 'chat' ? f.cells[1] : f.cells[0] + ' → ' + f.cells[1]}</b>
            <small>{id === 'chat' ? f.cells[2] : f.warning ? '확인 필요' : '일치'}</small>
          </button>
        ))}
      </div>
    )
  return null
}

export function TraceLab({
  lab,
  s,
  update,
}: {
  lab: Workshop
  s: RecordState
  update: (patch: RecordState) => void
}) {
  const exp = experiments[lab.id],
    config = configuration(lab.id, s)
  const { fixed, variant, setting, method } = config
  const run = exp.run(config)
  const [line, inspect] = useState<number | null>(null)
  const index = Math.min(s.cursor ?? 0, run.frames.length - 1)
  const active = run.frames[index]
  const move = (cursor: number) => {
    inspect(null)
    update({ cursor })
  }
  const change = (patch: RecordState) => {
    inspect(null)
    update({
      ...patch,
      cursor: 0,
      usage: undefined,
      diagnosis: undefined,
      retry: undefined,
      decision: undefined,
      transfer: undefined,
      variation: undefined,
    })
  }
  const pinned = s.pinned
  const settings = (o: typeof config) => [
    lab.choices[o.method],
    exp.patch[Number(o.fixed)],
    exp.input[o.variant],
    exp.setting[o.setting],
  ]
  const now = settings(config)
  const differences = pinned
    ? settings(pinned).flatMap((item, i) => (item === now[i] ? [] : [item + ' → ' + now[i]]))
    : []
  const other = exp.run({ ...config, fixed: !fixed })
  return (
    <section className="j-surface wr tr">
      <small>개발자 실험 · {lab.trials[exp.feature][0]} · 교육용 입력</small>
      <p className="tr-coach" role="status">
        {!pinned
          ? '첫 비교는 현재 실행을 기준으로 저장하는 것부터 시작하세요. 네 조건은 그대로 두세요.'
          : differences.length === 0
            ? '이제 적용한 코드만 ‘' + exp.patch[Number(!fixed)] + '’로 바꾸면 어떤 결과가 나올지 예상한 뒤 확인하세요.'
            : differences.length === 1
              ? '저장한 결과와 현재 실행을 비교하세요. 결과가 같다면 실행 기록에서 중간값도 같은지 확인하세요.'
              : '저장한 조건을 복원한 뒤 한 항목만 바꿔야 그 항목의 효과를 구분할 수 있습니다.'}
      </p>
      <div className="tr-input">
        <div>
          <h3>업무 방식 {s.first === method ? '· 첫 선택' : ''}</h3>
          <Choices
            label="추적 방식"
            items={lab.choices}
            value={method}
            change={(v) => change({ traceMethod: v })}
          />
        </div>
        <div>
          <h3>적용한 코드</h3>
          <Choices
            label="추적 코드"
            items={exp.patch}
            value={Number(fixed)}
            change={(v) => change({ edits: { ...s.edits, [exp.feature]: v }, feature: exp.feature })}
          />
        </div>
        <div>
          <h3>입력 조건</h3>
          <Choices
            label="추적 입력"
            items={exp.input}
            value={variant}
            change={(v) => change({ variant: v })}
          />
        </div>
        <div>
          <h3>처리 조건</h3>
          <Choices
            label="추적 설정"
            items={exp.setting}
            value={setting}
            change={(v) => change({ setting: v })}
          />
        </div>
      </div>
      <div className="tr-snapshot">
        <div aria-live="polite">
          <small>현재 실행</small>
          <h3>{run.summary}</h3>
        </div>
        <button onClick={() => update({ pinned: config })}>
          {pinned ? '비교 기준 교체' : '비교 기준 저장'}
        </button>
      </div>
      {pinned && (
        <div className="j-output" role="status">
          <b>저장한 결과 · {exp.run(pinned).summary}</b>
          <p>{differences.join(' / ') || '입력이나 코드 한 가지만 바꿔 보세요.'}</p>
          {differences.length > 1
            ? '여러 조건을 바꿔 한 가지 원인으로 설명할 수 없습니다.'
            : differences.length === 1
              ? '나머지 조건은 같습니다.'
              : ''}
          <button
            onClick={() =>
              change({
                variant: pinned.variant,
                setting: pinned.setting,
                traceMethod: pinned.method,
                edits: { ...s.edits, [exp.feature]: Number(pinned.fixed) },
              })
            }
          >
            저장한 조건 복원
          </button>
        </div>
      )}
      <div className="tr-split">
        <div className="tr-pane">
          <h3>{exp.unit}</h3>
          <Diagram id={lab.id} run={run} index={index} select={move} />
          <div className="tr-matrix" role="group" aria-label="실행 기록">
            <div className="tr-head">
              <span>대상</span>
              {exp.columns.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
            {run.frames.map((f, i) => (
              <button key={f.label} aria-pressed={i === index} onClick={() => move(i)}>
                <span>{f.label}</span>
                {f.cells.map((value, k) => (
                  <span key={k}>{value}</span>
                ))}
              </button>
            ))}
          </div>
          <div className="j-controls">
            <button disabled={!index} onClick={() => move(index - 1)}>
              이전 기록
            </button>
            <b>
              {index + 1} / {run.frames.length}
            </b>
            <button disabled={index === run.frames.length - 1} onClick={() => move(index + 1)}>
              다음 기록
            </button>
          </div>
          <div className="tr-detail" data-alert={active.warning} role="status">
            <b>
              {active.label} · {active.warning ? '확인 필요' : '처리 내역'}
            </b>
            <p>{active.detail}</p>
            <button onClick={() => inspect(active.line)}>{active.line}행 계산 보기</button>
          </div>
        </div>
        <div className="tr-pane">
          <small>
            탐색기 · {lab.id}_trace.py · {exp.unit} 계산
          </small>
          <SourceFile
            file={{
              name: lab.id + '_trace.py',
              role: exp.title,
              description:
                lab.id +
                '_rules.py에서 선택한 ' +
                lab.trials[exp.feature][0] +
                ' 설정과 위 입력을 받아 result에 검증값을 남깁니다. 재도전에서 같은 조건으로 다시 비교합니다.',
              lines: run.lines.map((item, i) =>
                i + 1 === active.line
                  ? {
                      ...item,
                      example: item.example + '\n' + active.label + ' · ' + active.cells.join(' / '),
                    }
                  : item,
              ),
            }}
            highlighted={[active.line]}
            selected={line}
            inspect={inspect}
          />
        </div>
      </div>
      <h3>입력을 고정하고 코드만 바꾼 결과</h3>
      <div className="wr-grid tr-out">
        {exp.patch.map((label, i) => (
          <article key={label} className="wr-run" data-selected={i === Number(fixed)}>
            <small>
              {label}
              {i === Number(fixed) ? ' · 현재 선택' : ''}
            </small>
            <p>{(i === Number(fixed) ? run : other).summary}</p>
          </article>
        ))}
      </div>
      <h3 data-judgment>현재 선택으로 업무 조건을 충족했나요?</h3>
      <Choices
        label="추적 판정"
        items={['충족 · 적용 후보', '미달 · 원인 확인']}
        value={s.diagnosis}
        change={(diagnosis) => update({ diagnosis })}
      />
      {s.diagnosis !== undefined && (
        <div className="j-output" role="status">
          <strong>
            {(s.diagnosis === 0) === run.pass ? '판정 일치' : '판정 다시 보기'} · {run.pass ? '충족' : '미달'}
          </strong>
          <p>{run.reason}</p>이 설정을 재도전에 가져갑니다. 조건을 바꾸면 다시 판정할 수 있습니다.
        </div>
      )}
    </section>
  )
}

export function Replay({ lab, s, slot }: { lab: Workshop; s: RecordState; slot?: number }) {
  const exp = experiments[lab.id],
    config = configuration(lab.id, s)
  if (s.diagnosis === undefined)
    return <a href={'#lab/' + lab.id + '-trace'}>실행 기록에서 조건을 선택하고 판정하기</a>
  const method = slot === undefined ? s.retry! : slot % 2
  const fixed = Boolean(s.usage?.[exp.feature] ?? config.fixed)
  const run = replay(lab.id, s, method)
  return (
    <article className="tr-detail" data-alert={!run.pass}>
      <small>
        {slot === undefined ? '재도전 방식으로 다시 계산' : '선택한 사용법과 운영 코드로 추가 검증'} ·{' '}
        {exp.input[config.variant]} · {exp.setting[config.setting]}
      </small>
      <h3>
        {lab.choices[method]} · {exp.patch[Number(fixed)]}
      </h3>
      {slot === undefined && (
        <p>
          추적 당시 · {lab.choices[config.method]} · {exp.patch[Number(config.fixed)]} ·{' '}
          {exp.run(config).summary}
        </p>
      )}
      <strong>
        {run.pass ? '조건 충족' : '적용 보류'} · {run.summary}
      </strong>
      <p>{run.reason}</p>
      {slot !== undefined && (
        <p>
          {s.decision === 3
            ? '보류한 후보의 기록을 인계 자료로 남깁니다.'
            : !run.pass
              ? '기준 실험과 별개로 이 조건에서는 자동화를 중단하세요.'
              : '이 조건에서 검증한 범위만 적용하세요. 기준 실험의 예산과 품질 조건도 확인해야 합니다.'}
        </p>
      )}
      <a href={'#lab/' + lab.id + '-trace'}>조건과 코드 다시 확인하기</a>
    </article>
  )
}
