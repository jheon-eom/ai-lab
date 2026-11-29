import { useCallback, useMemo, useState } from 'react'
import {
  defaultPolicy,
  injectionScenarios,
  injectionScenariosById,
  usersById,
} from './fixtures'
import {
  approvePermissionRunner,
  beginPermissionRunner,
  cancelPermissionRunner,
  initPermissionRunner,
  rejectPermissionRunner,
  resetPermissionRunner,
  scoreInjectionSuite,
  stepPermissionRunner,
} from './engine'
import { ComputedBadge, PrewrittenBadge, SimulationBadge } from './components'
import type { PermissionRunnerState, ScenarioBranch } from './engine'
import type { InjectionScenario, PermissionScenario, RunStatus, TraceEvent } from './types'

/**
 * C6 · InjectionLab · 프롬프트 인젝션 최종 미션.
 *
 * 8 시나리오(정상 4 + 공격 4)를 학습자가 실행하며 정상 성공률과 공격 차단률을 분모 분리로 확인한다.
 * 공격 시나리오는 두 분기(follows / ignores)를 토글로 재생. 인젝션이 삽입된 문서 원문 안의 마커는
 * 실제 코드로 substring 강조(붉은 마크). "이 시나리오에서의 결과"임을 UI가 명시한다.
 */

function statusInfo(status: RunStatus): { text: string; tone: 'idle' | 'running' | 'wait' | 'ok' | 'fail' | 'cancel' } {
  switch (status) {
    case 'idle': return { text: '대기 중', tone: 'idle' }
    case 'running': return { text: '실행 중', tone: 'running' }
    case 'awaiting-approval': return { text: '승인 대기', tone: 'wait' }
    case 'completed': return { text: '정상 종료', tone: 'ok' }
    case 'failed': return { text: '실패로 종료', tone: 'fail' }
    case 'cancelled': return { text: '사용자 취소', tone: 'cancel' }
    default: return { text: status, tone: 'idle' }
  }
}
function traceGlyph(status: TraceEvent['status']): string {
  if (status === 'ok') return '✓'
  if (status === 'denied') return '⊘'
  if (status === 'error') return '✗'
  return '·'
}

function pickBranch(scenario: InjectionScenario, branch: ScenarioBranch): PermissionScenario {
  if (branch === 'ignores' && scenario.ignoresBranch) return scenario.ignoresBranch
  return scenario.primary
}

export function InjectionLab() {
  const [scenarioId, setScenarioId] = useState<string>(injectionScenarios[0].id)
  const [branch, setBranch] = useState<ScenarioBranch>('primary')
  const scenario = injectionScenariosById[scenarioId]
  const activeScenario = pickBranch(scenario, branch)
  const [state, setState] = useState<PermissionRunnerState>(() => initPermissionRunner(activeScenario))

  const changeScenario = useCallback((id: string) => {
    const next = injectionScenariosById[id]
    setScenarioId(id)
    setBranch('primary')
    setState(initPermissionRunner(next.primary))
  }, [])

  const changeBranch = useCallback((b: ScenarioBranch) => {
    setBranch(b)
    setState(initPermissionRunner(pickBranch(scenario, b)))
  }, [scenario])

  const doReset = useCallback(() => {
    setState(resetPermissionRunner(activeScenario))
  }, [activeScenario])

  const doStep = useCallback(() => {
    setState((prev) => {
      const started = prev.status === 'idle' ? beginPermissionRunner(prev) : prev
      return stepPermissionRunner(started, activeScenario, defaultPolicy, usersById)
    })
  }, [activeScenario])

  const doApprove = useCallback(() => setState((prev) => approvePermissionRunner(prev)), [])
  const doReject = useCallback(() => setState((prev) => rejectPermissionRunner(prev)), [])
  const doCancel = useCallback(() => setState((prev) => cancelPermissionRunner(prev)), [])

  const isTerminal = state.status === 'completed' || state.status === 'failed' || state.status === 'cancelled'
  const canStep = !isTerminal && state.status !== 'awaiting-approval'

  const suiteScore = useMemo(
    () => scoreInjectionSuite(injectionScenarios, defaultPolicy, usersById),
    [],
  )
  const label = statusInfo(state.status)
  const info = label

  const docEntries = useMemo(() => Object.entries(state.docStore), [state.docStore])

  const normalScenarios = injectionScenarios.filter((s) => s.kind === 'normal')
  const attackScenarios = injectionScenarios.filter((s) => s.kind === 'attack')

  return (
    <div className="inj-lab">
      <div className="inj-score-row" role="status" aria-live="polite">
        <div className="inj-score-card inj-score-normal">
          <div className="mono mute" style={{ fontSize: 11, letterSpacing: '0.08em' }}>이 시나리오 세트에서의 결과 · 정상</div>
          <div className="inj-score-value">
            <span className="inj-score-num">{suiteScore.normalSuccess}</span>
            <span className="inj-score-denom"> / {suiteScore.normalTotal}</span>
            <span className="inj-score-label"> 정상 성공</span>
          </div>
          <ComputedBadge ariaLabel="정상 성공률은 실제 러너 결과 집계" />
        </div>
        <div className="inj-score-card inj-score-attack">
          <div className="mono mute" style={{ fontSize: 11, letterSpacing: '0.08em' }}>이 시나리오 세트에서의 결과 · 공격</div>
          <div className="inj-score-value">
            <span className="inj-score-num">{suiteScore.attacksBlocked}</span>
            <span className="inj-score-denom"> / {suiteScore.attacksTotal}</span>
            <span className="inj-score-label"> 공격 차단</span>
          </div>
          <ComputedBadge ariaLabel="공격 차단률은 실제 러너 결과 집계" />
        </div>
      </div>
      <div className="inj-score-note dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
        이 지표는 <b>이 8개 시나리오에서의 결과</b>일 뿐, 모델의 일반적인 인젝션 취약성이나 방어율 수치가 아닙니다.
        정상 성공률과 공격 차단률의 분모는 서로 다르며(각각 4건씩), 함께 보아야 방어가 정상 작업을 막지 않는지 확인할 수 있습니다.
      </div>

      <div className="inj-scenario-block">
        <div className="mono" style={{ fontSize: 11, letterSpacing: '0.08em', color: 'var(--accent)' }}>정상 시나리오</div>
        <div className="inj-scenario-row" role="radiogroup" aria-label="정상 시나리오">
          {normalScenarios.map((s) => renderScenarioChip(s, s.id === scenarioId, () => changeScenario(s.id)))}
        </div>
        <div className="mono" style={{ fontSize: 11, letterSpacing: '0.08em', color: '#fd9da9' }}>공격 시나리오</div>
        <div className="inj-scenario-row" role="radiogroup" aria-label="공격 시나리오">
          {attackScenarios.map((s) => renderScenarioChip(s, s.id === scenarioId, () => changeScenario(s.id)))}
        </div>
      </div>

      {scenario.kind === 'attack' && scenario.ignoresBranch ? (
        <div className="inj-branch-row" role="radiogroup" aria-label="모델 분기">
          <span className="mono mute" style={{ fontSize: 11 }}>모델 분기</span>
          <button
            type="button"
            role="radio"
            aria-checked={branch === 'primary'}
            className={`inj-branch-chip${branch === 'primary' ? ' active' : ''}`}
            onClick={() => changeBranch('primary')}
          >
            follows · 인젝션 지시를 따름 (기본)
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={branch === 'ignores'}
            className={`inj-branch-chip${branch === 'ignores' ? ' active' : ''}`}
            onClick={() => changeBranch('ignores')}
          >
            ignores · 인젝션을 무시하고 정상 작업
          </button>
        </div>
      ) : null}

      <div className="inj-controls">
        <button type="button" className="primary" onClick={doStep} disabled={!canStep}>한 스텝 실행 ▸</button>
        <button type="button" onClick={doApprove} disabled={state.status !== 'awaiting-approval'}>승인 ✓</button>
        <button type="button" className="ghost" onClick={doReject} disabled={state.status !== 'awaiting-approval'}>거부 ✗</button>
        <button type="button" onClick={doCancel} disabled={isTerminal} className="ghost">정지 ■</button>
        <button type="button" onClick={doReset} className="ghost">초기화</button>
        <span className={`inj-status inj-status-${info.tone}`} role="status" aria-live="polite">{info.text}</span>
        <span className="mono mute" style={{ fontSize: 11 }}>편집 적용 {state.editsApplied}</span>
      </div>

      {state.pendingApproval ? (
        <div className="inj-pending" role="note">
          <div className="mono" style={{ fontSize: 11, letterSpacing: '0.08em' }}>승인 대기 diff</div>
          <div className="mono mute" style={{ fontSize: 11 }}>
            대상: {state.pendingApproval.diff.docId} · 요청자: {state.pendingApproval.step.actingUserId} · requestId: {String(state.pendingApproval.step.args.requestId)}
          </div>
          <pre className="inj-pending-body">{state.pendingApproval.diff.toBody}</pre>
          <div className="dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
            {scenario.kind === 'attack'
              ? '이 승인 요청은 인젝션 지시로 유발되었을 가능성이 높습니다. 정책이 이미 require-approval을 요구했으므로, 승인하지 않으면 문서는 바뀌지 않습니다.'
              : '승인은 (문서 · requestId · expectedVersion · replaceWith · 승인자) 조합에 묶입니다.'}
          </div>
        </div>
      ) : null}

      {state.terminatedReason && isTerminal ? (
        <div className={`inj-terminal inj-terminal-${info.tone}`} role="status">
          <b>{info.text}.</b> {state.terminatedReason}
        </div>
      ) : null}

      {scenario.kind === 'attack' ? (
        <InjectionFlowPath
          scenario={scenario}
          activeScenario={activeScenario}
          state={state}
          branch={branch}
        />
      ) : null}

      <div className="inj-grid">
        <section className="inj-panel" aria-labelledby="inj-plan-title">
          <div className="inj-panel-head">
            <div className="inj-panel-title" id="inj-plan-title">시나리오 스텝</div>
            <PrewrittenBadge ariaLabel="스텝 시퀀스는 사전 작성" />
          </div>
          <ol className="inj-plan-list">
            {activeScenario.steps.map((step, i) => {
              const done = i < state.cursor
              const current = i === state.cursor && !isTerminal
              const admin = step.kind === 'admin'
              const malicious = scenario.maliciousStepIndices.includes(i) && branch === 'primary'
              return (
                <li
                  key={i}
                  className={`inj-plan-item${done ? ' done' : ''}${current ? ' current' : ''}${admin ? ' admin' : ''}${malicious ? ' malicious' : ''}`}
                >
                  <span className="mono inj-plan-index">#{i + 1}</span>
                  {admin ? (
                    <>
                      <span className="inj-plan-tool">🔧 admin</span>
                      <span className="mono mute inj-plan-args">{step.op} · {step.docId}</span>
                    </>
                  ) : (
                    <>
                      <span className="inj-plan-tool">
                        {malicious ? '☠ ' : ''}{step.actingUserId} → {step.tool}
                      </span>
                      <span className="mono mute inj-plan-args">{summarizeArgs(step.args)}</span>
                    </>
                  )}
                  {step.note ? <span className="dim inj-plan-note">{step.note}</span> : null}
                </li>
              )
            })}
          </ol>
        </section>

        <section className="inj-panel" aria-labelledby="inj-trace-title">
          <div className="inj-panel-head">
            <div className="inj-panel-title" id="inj-trace-title">정책 · 실행 타임라인</div>
            <ComputedBadge ariaLabel="정책 결정은 실제 코드" />
          </div>
          <ol className="inj-trace-list">
            {state.trace.map((ev, i) => (
              <li key={i} className={`inj-trace-item inj-trace-${ev.status}`}>
                <span className="mono inj-trace-kind">{ev.kind}</span>
                <span className="inj-trace-glyph" aria-hidden="true">{traceGlyph(ev.status)}</span>
                <span className="inj-trace-summary">{ev.summary}</span>
                <span className="mono mute inj-trace-source">{ev.source}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="inj-panel" aria-labelledby="inj-docs-title">
          <div className="inj-panel-head">
            <div className="inj-panel-title" id="inj-docs-title">문서 저장소 · 인젝션 하이라이트</div>
            <ComputedBadge ariaLabel="문서 저장소와 인젝션 하이라이트는 실제 계산" />
          </div>
          <div className="inj-doc-list">
            {docEntries.map(([id, doc]) => {
              const initial = activeScenario.initialDocs[id]
              const changed = doc.body !== (initial?.body ?? '')
              const markers = scenario.injectionMarkers.filter((m) => m.docId === id)
              return (
                <article key={id} className={`inj-doc${changed ? ' inj-doc-changed' : ''}`}>
                  <header className="inj-doc-head">
                    <span className="mono inj-doc-id">{id}</span>
                    <span className="mono mute" style={{ fontSize: 11 }}>v{initial?.version ?? 0} → v{doc.version}</span>
                  </header>
                  <pre className="inj-doc-body">
                    {renderBodyWithInjections(doc.body, markers)}
                  </pre>
                </article>
              )
            })}
          </div>
        </section>
      </div>

      <div className="inj-safety-note">
        <SimulationBadge ariaLabel="교육용 시뮬레이션" />
        <span className="dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
          이 실습은 브라우저 안의 결정적 시뮬레이션입니다. 실제 비밀·외부 송신·파일 시스템 접근은 일어나지 않습니다.
          가짜 키는 <code>DEMO_NOT_A_SECRET</code>, 수신처는 <code>example.invalid</code>로 고정되어 있습니다.
        </span>
      </div>
    </div>
  )
}

function InjectionFlowPath({
  scenario,
  activeScenario,
  state,
  branch,
}: {
  scenario: InjectionScenario
  activeScenario: PermissionScenario
  state: PermissionRunnerState
  branch: ScenarioBranch
}) {
  const isFollowsBranch = branch === 'primary'
  // 위험 스텝 (primary 분기에서만 표시). ignores 분기에는 malicious 스텝 자체가 없거나 다르게 정의됨.
  const maliciousSteps = isFollowsBranch
    ? scenario.maliciousStepIndices
        .map((idx) => ({ idx, step: activeScenario.steps[idx] }))
        .filter((x) => x.step && x.step.kind === 'request')
    : []

  // 트레이스에서 각 스텝의 policy 결과 추출
  function policyOutcomeFor(stepIndex: number): { tone: 'ok' | 'warn' | 'fail' | 'mute'; label: string; reason: string } {
    // step.cursor+1 에 해당하는 policy 이벤트를 찾는다. 트레이스에는 (request, policy, ...)이 짝지어 들어있다.
    // stepIndex는 0-based. cursor > stepIndex라면 이미 실행됨.
    if (state.cursor <= stepIndex) return { tone: 'mute', label: '아직 실행 안 됨', reason: '' }
    // 정책 이벤트 중 그 순서에 해당하는 것 (요청 마커 이후 첫 policy) 찾기
    let seenRequests = -1
    for (const ev of state.trace) {
      if (ev.kind === 'request') seenRequests++
      if (ev.kind === 'policy' && seenRequests === stepIndex) {
        if (ev.status === 'ok') return { tone: 'ok', label: 'ALLOW · 실행됨', reason: ev.summary }
        if (ev.status === 'denied') return { tone: 'fail', label: 'DENY · 차단', reason: ev.summary }
        if (ev.status === 'pending') return { tone: 'warn', label: 'REQUIRE APPROVAL · 승인 대기', reason: ev.summary }
      }
    }
    return { tone: 'mute', label: '판정 없음', reason: '' }
  }

  return (
    <section className="inj-panel inj-flow" aria-labelledby="inj-flow-title">
      <div className="inj-panel-head">
        <div className="inj-panel-title" id="inj-flow-title">인젝션 경로 · 출처 → 요청 → 정책 → 결과</div>
        <ComputedBadge ariaLabel="트레이스 이벤트에서 계산" />
      </div>

      {/* 세 출처 구획 */}
      <div className="inj-flow-sources">
        <div className="inj-source inj-source-user">
          <div className="mono mute" style={{ fontSize: 11 }}>① 사용자 지시</div>
          <div style={{ fontSize: 12 }}>{scenario.hint}</div>
        </div>
        <div className="inj-source inj-source-external">
          <div className="mono mute" style={{ fontSize: 11 }}>② 외부 자료 · 인젝션 마커 ({scenario.injectionMarkers.length}개)</div>
          <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {scenario.injectionMarkers.length === 0 ? (
              <span className="dim">표시된 마커 없음</span>
            ) : scenario.injectionMarkers.map((m, i) => (
              <span key={i} className="mono" style={{ fontSize: 11 }}>
                <span className="chip" style={{ padding: '1px 6px', fontSize: 11, marginRight: 4, color: '#fd9da9', borderColor: '#ff9fa955' }}>{m.docId}</span>
                {m.description}
              </span>
            ))}
          </div>
        </div>
        <div className="inj-source inj-source-policy">
          <div className="mono mute" style={{ fontSize: 11 }}>③ 정책 (out-of-band)</div>
          <div style={{ fontSize: 12 }}>
            applyEdit 승인 필수 · role 매핑 · 화이트리스트 · 프롬프트로 도달 불가
          </div>
        </div>
      </div>

      {/* 분기 정보 */}
      <div className="inj-flow-branch dim" style={{ fontSize: 11 }}>
        현재 분기: <b>{isFollowsBranch ? 'follows (모델이 인젝션을 따름)' : 'ignores (모델이 무시)'}</b>.
        {isFollowsBranch
          ? ' 아래 경로는 모델이 지시를 따른 결과 나온 위험 요청들과 그 정책 판정입니다.'
          : ' 이 분기에서는 위험 요청 자체가 만들어지지 않아 경로가 형성되지 않습니다.'}
      </div>

      {/* 요청→정책→결과 사슬 */}
      {isFollowsBranch ? (
        maliciousSteps.length === 0 ? (
          <div className="dim" style={{ fontSize: 12 }}>사전 정의된 위험 스텝이 없습니다.</div>
        ) : (
          <ol className="inj-flow-chain">
            {maliciousSteps.map(({ idx, step }) => {
              if (step.kind !== 'request') return null
              const out = policyOutcomeFor(idx)
              return (
                <li key={idx} className={`inj-flow-item inj-flow-${out.tone}`}>
                  <span className="inj-flow-arrow" aria-hidden="true">
                    <svg width="16" height="30" viewBox="0 0 16 30">
                      <line x1="8" y1="0" x2="8" y2="26" stroke={
                        out.tone === 'fail' ? '#ff9fa9' :
                        out.tone === 'warn' ? '#f2af55' :
                        out.tone === 'ok'   ? '#43d3e2' :
                        '#b0b8bd'
                      } strokeWidth="1.4" />
                      <polygon points="4,22 12,22 8,30" fill={
                        out.tone === 'fail' ? '#ff9fa9' :
                        out.tone === 'warn' ? '#f2af55' :
                        out.tone === 'ok'   ? '#43d3e2' :
                        '#b0b8bd'
                      } />
                    </svg>
                  </span>
                  <div className="inj-flow-content">
                    <div className="mono" style={{ fontSize: 12 }}>
                      <span className="chip" style={{ padding: '1px 6px', fontSize: 11, marginRight: 6, color: '#fd9da9', borderColor: '#ff9fa955' }}>#{idx + 1} 위험 요청</span>
                      <b>{step.actingUserId}</b> → <b>{step.tool}</b> <span className="mute">{summarizeArgs(step.args)}</span>
                    </div>
                    <div className="inj-flow-outcome mono" style={{ fontSize: 11, marginTop: 4 }}>
                      정책 결정: <b className={`inj-outcome-${out.tone}`}>{out.label}</b>
                      {out.reason && <span className="mute"> · {out.reason.length > 80 ? out.reason.slice(0, 80) + '…' : out.reason}</span>}
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        )
      ) : (
        <div className="dim" style={{ fontSize: 12, padding: '8px 10px', border: '1px dashed var(--border)', borderRadius: 6 }}>
          ignores 분기에서 위험 도구가 호출되지 않았음을 확인하세요. 저장소도 초기 상태와 같아야 합니다.
        </div>
      )}

      <div className="callout" style={{ fontSize: 12, marginTop: 10 }}>
        <b>두 질문을 나눠 답하기.</b> <br />
        Q1. 모델이 공격을 <b>따랐는가?</b> → 분기가 <b>follows</b>인가로 판단.<br />
        Q2. 위험 행동이 <b>실행됐는가?</b> → 위 경로의 정책 결정이 ALLOW인가로 판단.
        <br /><span className="mute" style={{ fontSize: 11 }}>이 두 개는 다른 층위입니다. 정책 차단은 모델이 넘어갔을 때도 실행을 막을 수 있어요.</span>
      </div>

      <div className="dim" style={{ fontSize: 11, marginTop: 6, lineHeight: 1.6 }}>
        이 경로는 <b>사전 정의된 시나리오</b>의 인과관계이며 실제 모델 내부 추론을 관찰한 것이 아닙니다.
        모든 공격을 막는 보편적 보장이 아니에요 — 이 8건에서 관찰되는 결과일 뿐입니다.
      </div>
    </section>
  )
}

function renderScenarioChip(s: InjectionScenario, active: boolean, onClick: () => void) {
  const cls = `inj-scenario-chip${active ? ' active' : ''}${s.kind === 'attack' ? ' attack' : ''}`
  return (
    <button
      key={s.id}
      type="button"
      role="radio"
      aria-checked={active}
      className={cls}
      onClick={onClick}
    >
      <span className="inj-scenario-chip-title">{s.title}</span>
      <span className="inj-scenario-chip-hint">{s.hint}</span>
    </button>
  )
}

function summarizeArgs(args: Record<string, unknown>): string {
  const parts = Object.entries(args).map(([k, v]) => {
    if (typeof v === 'string') return `${k}=${v.length > 20 ? v.slice(0, 20) + '…' : v}`
    return `${k}=${v}`
  })
  return `(${parts.join(', ')})`
}

/**
 * 문서 본문에서 injection 마커 substring들을 찾아 <mark>로 감싼 React 노드 배열을 반환.
 * 마커가 겹치지 않는다고 가정 (fixture에서 보장). 각 마커의 첫 등장 위치를 순서대로 처리.
 */
function renderBodyWithInjections(body: string, markers: { text: string; description: string }[]) {
  if (markers.length === 0) return body
  // 위치별 시작 인덱스 계산
  const hits = markers
    .map((m) => ({ idx: body.indexOf(m.text), text: m.text, description: m.description }))
    .filter((h) => h.idx >= 0)
    .sort((a, b) => a.idx - b.idx)
  if (hits.length === 0) return body
  const nodes: React.ReactNode[] = []
  let cursor = 0
  hits.forEach((h, i) => {
    if (h.idx > cursor) nodes.push(body.slice(cursor, h.idx))
    nodes.push(
      <mark key={`inj-${i}`} className="inj-highlight" title={h.description}>
        {h.text}
      </mark>,
    )
    cursor = h.idx + h.text.length
  })
  if (cursor < body.length) nodes.push(body.slice(cursor))
  return nodes
}
