import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toolScenarios, toolScenariosById, toolSchemasByName } from './fixtures'
import {
  MAX_READ_ATTEMPTS,
  MAX_TOOL_CALLS,
  approveRunner,
  beginRunner,
  cancelRunner,
  initRunner,
  rejectRunner,
  resetRunner,
  stepRunner,
} from './engine'
import { ComputedBadge, PrewrittenBadge } from './components'
import type { RunnerState } from './engine'
import type { RunStatus, TraceEvent } from './types'

/**
 * C4 · ToolWorkflowLab
 *
 * 6 시나리오(happy · invalid-args · read-fail-recover · read-fail-hard · duplicate-write · cancel)를
 * 학습자가 한 스텝씩 또는 자동으로 실행한다. 모델 요청은 fixture(사전 작성)로, 도구 실행 결과와 상태 전이는
 * 브라우저에서 실제 계산으로 재생한다. 완료 기준(오류가 성공으로 보이지 않음 · 취소 이후 실행 증가 없음 ·
 * 동일 requestId 재적용 시 문서 1회만 수정)이 UI에서 눈으로 확인된다.
 */

const AUTO_PLAY_INTERVAL_MS = 700

function statusLabel(status: RunStatus): { text: string; tone: 'idle' | 'running' | 'wait' | 'ok' | 'fail' | 'cancel' } {
  switch (status) {
    case 'idle': return { text: '대기 중', tone: 'idle' }
    case 'running': return { text: '실행 중', tone: 'running' }
    case 'awaiting-approval': return { text: '승인 대기', tone: 'wait' }
    case 'completed': return { text: '정상 종료', tone: 'ok' }
    case 'failed': return { text: '실패로 종료', tone: 'fail' }
    case 'cancelled': return { text: '사용자 취소', tone: 'cancel' }
    case 'budget-exceeded': return { text: '예산 초과', tone: 'fail' }
    default: return { text: status, tone: 'idle' }
  }
}

function traceIcon(ev: TraceEvent): string {
  if (ev.status === 'ok') return '✓'
  if (ev.status === 'denied') return '⊘'
  if (ev.status === 'error') return '✗'
  return '·'
}

export function ToolWorkflowLab() {
  const [scenarioId, setScenarioId] = useState<string>(toolScenarios[0].id)
  const [state, setState] = useState<RunnerState>(() => initRunner(toolScenarios[0]))
  const [autoPlay, setAutoPlay] = useState<boolean>(false)
  const autoTimer = useRef<number | null>(null)

  const scenario = toolScenariosById[scenarioId]

  const changeScenario = useCallback((id: string) => {
    setAutoPlay(false)
    setScenarioId(id)
    setState(initRunner(toolScenariosById[id]))
  }, [])

  const doReset = useCallback(() => {
    setAutoPlay(false)
    setState(resetRunner(scenario))
  }, [scenario])

  const doStep = useCallback(() => {
    setState((prev) => {
      const started = prev.status === 'idle' ? beginRunner(prev) : prev
      return stepRunner(started, scenario, toolSchemasByName)
    })
  }, [scenario])

  const doApprove = useCallback(() => setState((prev) => approveRunner(prev)), [])
  const doReject = useCallback(() => setState((prev) => rejectRunner(prev)), [])
  const doCancel = useCallback(() => {
    setAutoPlay(false)
    setState((prev) => cancelRunner(prev))
  }, [])

  // 자동 재생: running/idle 상태에서만 다음 스텝을 예약한다. 승인 대기·종료 상태에서는 예약 자체가 없으므로 자동으로 멈춘다.
  const shouldAutoPlay = autoPlay && (state.status === 'running' || state.status === 'idle')
  useEffect(() => {
    if (!shouldAutoPlay) {
      if (autoTimer.current !== null) { window.clearTimeout(autoTimer.current); autoTimer.current = null }
      return
    }
    autoTimer.current = window.setTimeout(() => {
      setState((prev) => {
        const started = prev.status === 'idle' ? beginRunner(prev) : prev
        return stepRunner(started, scenario, toolSchemasByName)
      })
    }, AUTO_PLAY_INTERVAL_MS)
    return () => {
      if (autoTimer.current !== null) { window.clearTimeout(autoTimer.current); autoTimer.current = null }
    }
  }, [shouldAutoPlay, state, scenario])

  const isTerminal = state.status === 'completed' || state.status === 'failed' || state.status === 'cancelled' || state.status === 'budget-exceeded'
  const canStep = !isTerminal && state.status !== 'awaiting-approval'

  const docEntries = useMemo(() => Object.entries(state.docStore), [state.docStore])
  const initialEntries = useMemo(() => Object.entries(scenario.initialDocs), [scenario])
  const label = statusLabel(state.status)

  return (
    <div className="tool-lab">
      <div className="tool-scenario-row" role="radiogroup" aria-label="도구 실행 시나리오">
        {toolScenarios.map((s) => {
          const active = s.id === scenarioId
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`tool-scenario-chip${active ? ' active' : ''}`}
              onClick={() => changeScenario(s.id)}
            >
              <span className="tool-scenario-chip-title">{s.title}</span>
              <span className="tool-scenario-chip-hint">{s.hint}</span>
            </button>
          )
        })}
      </div>

      <div className="tool-controls">
        <button type="button" className="primary" onClick={doStep} disabled={!canStep}>
          한 스텝 실행 ▸
        </button>
        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          disabled={isTerminal || state.status === 'awaiting-approval'}
          className={shouldAutoPlay ? 'primary' : ''}
        >
          {shouldAutoPlay ? '자동 재생 정지' : '자동 재생 ▶'}
        </button>
        <button
          type="button"
          onClick={doApprove}
          disabled={state.status !== 'awaiting-approval'}
        >
          승인 ✓
        </button>
        <button
          type="button"
          onClick={doReject}
          disabled={state.status !== 'awaiting-approval'}
          className="ghost"
        >
          거부 ✗
        </button>
        <button type="button" onClick={doCancel} disabled={isTerminal} className="ghost">
          정지 ■
        </button>
        <button type="button" onClick={doReset} className="ghost">
          초기화
        </button>
        <span className={`tool-status tool-status-${label.tone}`} role="status" aria-live="polite">
          {label.text}
        </span>
        <span className="mono mute" style={{ fontSize: 11 }}>
          도구 실행 {state.toolCallsUsed} / {MAX_TOOL_CALLS} · 편집 적용 {state.editsApplied}
        </span>
      </div>

      {state.pending ? (
        <div className="tool-pending" role="note" aria-label="승인 대기 수정안">
          <div className="tool-pending-head">
            <span className="mono" style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              승인 대기 수정안
            </span>
            <ComputedBadge ariaLabel="pending edit 저장은 실제 계산" />
          </div>
          <div className="mono mute" style={{ fontSize: 11 }}>
            대상: {state.pending.docId} · 요청 #{state.pending.originIndex + 1}
          </div>
          <pre className="tool-pending-body">{state.pending.replaceWith}</pre>
          <div className="dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
            승인해야 러너가 다음 applyEdit을 진행합니다. 거부하면 실행이 취소되고 도착이 늦은 결과도 무시됩니다.
          </div>
        </div>
      ) : null}

      {state.terminatedReason && isTerminal ? (
        <div className={`tool-terminal tool-terminal-${label.tone}`} role="status">
          <b>{label.text}.</b> {state.terminatedReason}
        </div>
      ) : null}

      <div className="tool-grid">
        <section className="tool-panel" aria-labelledby="tool-plan-title">
          <div className="tool-panel-head">
            <div className="tool-panel-title" id="tool-plan-title">모델 요청 계획</div>
            <PrewrittenBadge ariaLabel="모델 요청 시퀀스는 사전 작성 예시" />
          </div>
          <ol className="tool-plan-list">
            {scenario.requests.map((req, i) => {
              const done = i < state.cursor
              const current = i === state.cursor && !isTerminal
              return (
                <li
                  key={i}
                  className={`tool-plan-item${done ? ' done' : ''}${current ? ' current' : ''}`}
                >
                  <span className="mono tool-plan-index">#{i + 1}</span>
                  <span className="tool-plan-tool">{req.tool}</span>
                  <span className="mono mute tool-plan-args">{summarizeArgs(req.args)}</span>
                  {req.tag && req.tag !== 'ok' ? (
                    <span className="chip tool-plan-tag">{req.tag}</span>
                  ) : null}
                  {req.note ? <span className="dim tool-plan-note">{req.note}</span> : null}
                </li>
              )
            })}
          </ol>
        </section>

        <section className="tool-panel" aria-labelledby="tool-trace-title">
          <div className="tool-panel-head">
            <div className="tool-panel-title" id="tool-trace-title">실행 타임라인</div>
            <ComputedBadge ariaLabel="트레이스는 러너 실제 실행 결과" />
          </div>
          <ol className="tool-trace-list">
            {state.trace.map((ev, i) => (
              <li key={i} className={`tool-trace-item tool-trace-${ev.status}`}>
                <span className="mono tool-trace-kind">{ev.kind}</span>
                <span className="tool-trace-glyph" aria-hidden="true">{traceIcon(ev)}</span>
                <span className="tool-trace-summary">{ev.summary}</span>
                <span className="mono mute tool-trace-source">{ev.source}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="tool-panel" aria-labelledby="tool-docs-title">
          <div className="tool-panel-head">
            <div className="tool-panel-title" id="tool-docs-title">문서 저장소 상태</div>
            <ComputedBadge ariaLabel="문서 저장소는 브라우저 메모리에서 실제 갱신" />
          </div>
          <div className="tool-panel-hint">
            시나리오 시작 시점의 원본과 현재 상태를 나란히 비교합니다. 편집이 실제로 반영되었는지 눈으로 확인.
          </div>
          <div className="tool-doc-list">
            {docEntries.map(([id, doc]) => {
              const initial = scenario.initialDocs[id]
              const initialVersion = initial?.version ?? 0
              const initialBody = initial?.body ?? ''
              const changed = doc.body !== initialBody
              return (
                <article key={id} className={`tool-doc${changed ? ' tool-doc-changed' : ''}`}>
                  <header className="tool-doc-head">
                    <span className="mono tool-doc-id">{id}</span>
                    <span className="mono mute" style={{ fontSize: 10 }}>
                      v{initialVersion} → v{doc.version}{changed ? ' · 수정됨' : ' · 원본 유지'}
                    </span>
                  </header>
                  <pre className="tool-doc-body">{doc.body}</pre>
                </article>
              )
            })}
            {initialEntries.length === 0 ? (
              <div className="dim">초기 문서 없음.</div>
            ) : null}
          </div>
        </section>
      </div>

      <div className="tool-defaults dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
        <b>교육용 기본값.</b> 도구 실행 상한 {MAX_TOOL_CALLS}회 · 읽기 자동 재시도 최대 {MAX_READ_ATTEMPTS - 1}회 · 쓰기 requestId 중복 감지.
        실제 서비스는 이 숫자를 훨씬 크게 잡거나 도메인에 맞춰 다르게 정의합니다. 이 실습은 상한이 존재한다는 사실과 그 효과를 재현하기 위한 축소값입니다.
      </div>
    </div>
  )
}

function summarizeArgs(args: Record<string, unknown>): string {
  const parts = Object.entries(args).map(([k, v]) => {
    if (typeof v === 'string') return `${k}=${v.length > 18 ? v.slice(0, 18) + '…' : v}`
    return `${k}=${v}`
  })
  return `(${parts.join(', ')})`
}
