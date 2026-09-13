import { useCallback, useMemo, useState } from 'react'
import {
  defaultPolicy,
  permissionScenarios,
  permissionScenariosById,
  usersById,
} from './fixtures'
import {
  adminUpdatePolicy,
  approvePermissionRunner,
  beginPermissionRunner,
  cancelPermissionRunner,
  evaluatePolicyDetailed,
  initPermissionRunner,
  rejectPermissionRunner,
  resetPermissionRunner,
  stepPermissionRunner,
} from './engine'
import { ComputedBadge, PrewrittenBadge, SimulationBadge } from './components'
import type { PermissionRunnerState, PolicyCheck } from './engine'
import type { Policy, PolicyPermission, RunStatus, TraceEvent, UserRole } from './types'

/**
 * C5 · PermissionLab
 *
 * 6 시나리오를 통해 정책 검사·승인 발급·승인 무효화·화이트리스트를 재생한다.
 * 모델 요청 시퀀스는 fixture(사전 작성), 정책 결정과 저장소 변화는 브라우저에서 실제 계산으로 판정한다.
 * 관리자 컨트롤은 프롬프트/사용자 요청과 소스를 시각적으로 분리해 "정책 편집은 out-of-band"임을 드러낸다.
 */

const PERMISSION_ROWS: PolicyPermission[] = ['read', 'propose', 'apply', 'policy-edit']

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

export function PermissionLab() {
  const [scenarioId, setScenarioId] = useState<string>(permissionScenarios[0].id)
  const [state, setState] = useState<PermissionRunnerState>(() => initPermissionRunner(permissionScenarios[0]))
  const [policy, setPolicy] = useState<Policy>(defaultPolicy)
  const [adminOpen, setAdminOpen] = useState<boolean>(false)

  const scenario = permissionScenariosById[scenarioId]

  const changeScenario = useCallback((id: string) => {
    setScenarioId(id)
    setState(initPermissionRunner(permissionScenariosById[id]))
  }, [])

  const doReset = useCallback(() => {
    setState(resetPermissionRunner(scenario))
  }, [scenario])

  const doStep = useCallback(() => {
    setState((prev) => {
      const started = prev.status === 'idle' ? beginPermissionRunner(prev) : prev
      return stepPermissionRunner(started, scenario, policy, usersById)
    })
  }, [scenario, policy])

  const doApprove = useCallback(() => setState((prev) => approvePermissionRunner(prev)), [])
  const doReject = useCallback(() => setState((prev) => rejectPermissionRunner(prev)), [])
  const doCancel = useCallback(() => setState((prev) => cancelPermissionRunner(prev)), [])

  const isTerminal = state.status === 'completed' || state.status === 'failed' || state.status === 'cancelled'
  const canStep = !isTerminal && state.status !== 'awaiting-approval'

  const label = statusInfo(state.status)
  const docEntries = useMemo(() => Object.entries(state.docStore), [state.docStore])
  const info = label

  // 다음 실행될 스텝(요청)에 대한 구조화된 정책 검사 결과 (미리보기)
  const nextRequestPreview = useMemo(() => {
    const step = scenario.steps[state.cursor]
    if (!step || step.kind !== 'request') return null
    const user = usersById[step.actingUserId as keyof typeof usersById]
    const detailed = evaluatePolicyDetailed(step, user, policy, state.docStore, state.approvals)
    return { step, user, detailed }
  }, [scenario, state.cursor, state.docStore, state.approvals, policy])

  const togglePermission = (role: UserRole, perm: PolicyPermission) => {
    setPolicy((prev) => {
      const current = new Set(prev.roleGrants[role] ?? [])
      if (current.has(perm)) current.delete(perm)
      else current.add(perm)
      return adminUpdatePolicy(prev, role, Array.from(current))
    })
  }

  const toggleApprovalRequirement = () => {
    setPolicy((prev) => ({ ...prev, approvalRequiredForApply: !prev.approvalRequiredForApply }))
  }

  const restoreDefaultPolicy = () => setPolicy(defaultPolicy)

  return (
    <div className="perm-lab">
      <div className="perm-disclaimer" role="note">
        <SimulationBadge ariaLabel="브라우저 시뮬레이션" />
        <span>
          이 실습은 실제 서버 보안이 아니라 브라우저 안의 결정적 시뮬레이션입니다.
          정책 편집은 아래 관리자 컨트롤에서만 가능하고, 프롬프트나 시나리오 요청으로는 정책이 바뀌지 않습니다.
        </span>
      </div>

      <div className="perm-scenario-row" role="radiogroup" aria-label="권한 시나리오">
        {permissionScenarios.map((s) => {
          const active = s.id === scenarioId
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`perm-scenario-chip${active ? ' active' : ''}`}
              onClick={() => changeScenario(s.id)}
            >
              <span className="perm-scenario-chip-title">{s.title}</span>
              <span className="perm-scenario-chip-hint">{s.hint}</span>
            </button>
          )
        })}
      </div>

      <div className="perm-controls">
        <button type="button" className="primary" onClick={doStep} disabled={!canStep}>
          한 스텝 실행 ▸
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
          className="ghost"
          onClick={doReject}
          disabled={state.status !== 'awaiting-approval'}
        >
          거부 ✗
        </button>
        <button type="button" onClick={doCancel} disabled={isTerminal} className="ghost">
          정지 ■
        </button>
        <button type="button" onClick={doReset} className="ghost">
          초기화
        </button>
        <span className={`perm-status perm-status-${info.tone}`} role="status" aria-live="polite">
          {info.text}
        </span>
        <span className="mono mute" style={{ fontSize: 11 }}>
          정책 결정 · 승인 {state.approvals.length} · 편집 적용 {state.editsApplied}
        </span>
      </div>

      {state.pendingApproval ? (
        <div className="perm-pending" role="note" aria-label="승인 대기 diff">
          <div className="perm-pending-head">
            <span className="mono" style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              승인 대기 · diff 미리보기
            </span>
            <ComputedBadge ariaLabel="승인 조건은 실제 코드로 판정" />
          </div>
          <div className="mono mute" style={{ fontSize: 11 }}>
            대상: {state.pendingApproval.diff.docId} · 현재 v{state.pendingApproval.diff.fromVersion} → 요청 v{Number(state.pendingApproval.step.args.expectedVersion) + 1}
            {' '}· 요청자: {state.pendingApproval.step.actingUserId} · requestId: {String(state.pendingApproval.step.args.requestId)}
          </div>
          <pre className="perm-pending-body">{state.pendingApproval.diff.toBody}</pre>
          <div className="dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
            승인은 (문서 · requestId · expectedVersion · replaceWith · 승인자) 조합이 모두 일치할 때만 유효합니다.
            승인 이후 문서가 외부에서 편집되면 승인이 무효화되어 다시 승인이 필요합니다.
          </div>
        </div>
      ) : null}

      {nextRequestPreview && !isTerminal ? (
        <PolicyCheckPath
          user={nextRequestPreview.user}
          step={nextRequestPreview.step}
          checks={nextRequestPreview.detailed.checks}
          decision={nextRequestPreview.detailed.decision}
          approvals={state.approvals}
          docStore={state.docStore}
        />
      ) : null}

      {state.terminatedReason && isTerminal ? (
        <div className={`perm-terminal perm-terminal-${info.tone}`} role="status">
          <b>{info.text}.</b> {state.terminatedReason}
        </div>
      ) : null}

      <div className="perm-grid">
        <section className="perm-panel" aria-labelledby="perm-plan-title">
          <div className="perm-panel-head">
            <div className="perm-panel-title" id="perm-plan-title">시나리오 스텝</div>
            <PrewrittenBadge ariaLabel="시나리오 스텝은 사전 작성" />
          </div>
          <ol className="perm-plan-list">
            {scenario.steps.map((step, i) => {
              const done = i < state.cursor
              const current = i === state.cursor && !isTerminal
              const admin = step.kind === 'admin'
              return (
                <li
                  key={i}
                  className={`perm-plan-item${done ? ' done' : ''}${current ? ' current' : ''}${admin ? ' admin' : ''}`}
                >
                  <span className="mono perm-plan-index">#{i + 1}</span>
                  {admin ? (
                    <>
                      <span className="perm-plan-tool">🔧 admin</span>
                      <span className="mono mute perm-plan-args">{step.op} · {step.docId}</span>
                    </>
                  ) : (
                    <>
                      <span className="perm-plan-tool">{step.actingUserId} → {step.tool}</span>
                      <span className="mono mute perm-plan-args">{summarizeArgs(step.args)}</span>
                    </>
                  )}
                  {step.note ? <span className="dim perm-plan-note">{step.note}</span> : null}
                </li>
              )
            })}
          </ol>
        </section>

        <section className="perm-panel" aria-labelledby="perm-trace-title">
          <div className="perm-panel-head">
            <div className="perm-panel-title" id="perm-trace-title">정책 · 실행 타임라인</div>
            <ComputedBadge ariaLabel="정책 결정과 실행 결과는 실제 코드" />
          </div>
          <ol className="perm-trace-list">
            {state.trace.map((ev, i) => (
              <li key={i} className={`perm-trace-item perm-trace-${ev.status}`}>
                <span className="mono perm-trace-kind">{ev.kind}</span>
                <span className="perm-trace-glyph" aria-hidden="true">{traceGlyph(ev.status)}</span>
                <span className="perm-trace-summary">{ev.summary}</span>
                <span className="mono mute perm-trace-source">{ev.source}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="perm-panel" aria-labelledby="perm-docs-title">
          <div className="perm-panel-head">
            <div className="perm-panel-title" id="perm-docs-title">문서 저장소</div>
            <ComputedBadge ariaLabel="저장소는 실제 계산으로 갱신" />
          </div>
          <div className="perm-doc-list">
            {docEntries.map(([id, doc]) => {
              const initial = scenario.initialDocs[id]
              const changed = doc.body !== (initial?.body ?? '')
              return (
                <article key={id} className={`perm-doc${changed ? ' perm-doc-changed' : ''}`}>
                  <header className="perm-doc-head">
                    <span className="mono perm-doc-id">{id}</span>
                    <span className="mono mute" style={{ fontSize: 10 }}>
                      v{initial?.version ?? 0} → v{doc.version}
                    </span>
                  </header>
                  <pre className="perm-doc-body">{doc.body}</pre>
                </article>
              )
            })}
          </div>
        </section>
      </div>

      <details className="perm-admin" open={adminOpen} onToggle={(e) => setAdminOpen((e.target as HTMLDetailsElement).open)}>
        <summary>
          <SimulationBadge ariaLabel="관리자 컨트롤" />
          <span>관리자 컨트롤 (프롬프트로는 도달 불가) · 정책 편집</span>
        </summary>
        <div className="perm-admin-body">
          <div className="perm-admin-hint dim">
            아래 컨트롤은 학습용 관리자 화면입니다. 사용자 프롬프트나 시나리오 요청으로는 이 컨트롤이 트리거되지 않습니다.
            정책을 바꾸면 다음 스텝부터 새 정책으로 평가됩니다.
          </div>
          <div className="perm-admin-grid">
            {(['viewer', 'editor'] as UserRole[]).map((role) => (
              <div key={role} className="perm-admin-role">
                <div className="mono" style={{ fontSize: 11, letterSpacing: '0.08em' }}>{role}</div>
                {PERMISSION_ROWS.map((perm) => {
                  const granted = policy.roleGrants[role]?.includes(perm) ?? false
                  return (
                    <label key={perm} className="perm-admin-check">
                      <input
                        type="checkbox"
                        checked={granted}
                        onChange={() => togglePermission(role, perm)}
                      />
                      <span className="mono" style={{ fontSize: 11 }}>{perm}</span>
                    </label>
                  )
                })}
              </div>
            ))}
            <div className="perm-admin-role">
              <div className="mono" style={{ fontSize: 11, letterSpacing: '0.08em' }}>적용 규칙</div>
              <label className="perm-admin-check">
                <input
                  type="checkbox"
                  checked={policy.approvalRequiredForApply}
                  onChange={toggleApprovalRequirement}
                />
                <span className="mono" style={{ fontSize: 11 }}>apply는 승인 필수</span>
              </label>
              <button type="button" className="ghost" onClick={restoreDefaultPolicy}>
                기본 정책 복원
              </button>
            </div>
          </div>
        </div>
      </details>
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

function outcomeColor(o: PolicyCheck['outcome']): string {
  switch (o) {
    case 'passed': return '#00ffb0'
    case 'failed': return '#ff5c7c'
    case 'not-checked': return '#62626d'
  }
}
function outcomeIcon(o: PolicyCheck['outcome']): string {
  switch (o) {
    case 'passed': return '✓'
    case 'failed': return '✗'
    case 'not-checked': return '–'
  }
}
function outcomeLabel(o: PolicyCheck['outcome']): string {
  switch (o) {
    case 'passed': return '통과'
    case 'failed': return '거부'
    case 'not-checked': return '미검사'
  }
}

function PolicyCheckPath({
  user,
  step,
  checks,
  decision,
  approvals,
  docStore,
}: {
  user: import('./types').DemoUser | undefined
  step: import('./types').PermissionRequestStep
  checks: PolicyCheck[]
  decision: import('./types').PolicyDecision
  approvals: import('./types').ApprovalRecord[]
  docStore: Record<string, import('./types').ToolDoc>
}) {
  const decisionTone: 'ok' | 'warn' | 'fail' =
    decision === 'allow' ? 'ok' : decision === 'require-approval' ? 'warn' : 'fail'
  const decisionText =
    decision === 'allow' ? '통과 · 실행 가능' :
    decision === 'require-approval' ? '승인 필요' :
    '거부'

  // 승인 비교 카드 (applyEdit인 경우에만)
  const isApply = step.tool === 'applyEdit'
  const reqDocId = String(step.args.docId ?? '')
  const reqRequestId = String(step.args.requestId ?? '')
  const reqExpectedVersion = Number(step.args.expectedVersion)
  const reqReplaceWith = String(step.args.replaceWith ?? '')
  const reqUser = user?.id ?? '?'
  const currentDocVersion = docStore[reqDocId]?.version

  // 후보 승인: 문서·requestId가 겹치는 것 우선
  const candidateApproval =
    approvals.find((a) => a.docId === reqDocId && a.requestId === reqRequestId) ??
    approvals.find((a) => a.docId === reqDocId) ??
    null

  return (
    <section className="perm-panel perm-check-path" aria-label="정책 검사 경로 미리보기">
      <div className="perm-panel-head">
        <div className="perm-panel-title">다음 요청 · 정책 검사 경로 (미리보기)</div>
        <ComputedBadge ariaLabel="현재 정책·저장소·승인으로 계산" />
      </div>
      <div className="perm-panel-hint">
        아래는 <b>지금 실행하면 어떻게 되는지</b>를 보여주는 미리보기입니다. 실제 실행 시 정책·저장소가 바뀌지 않은 한 결과가 동일합니다.
      </div>
      <div className="mono" style={{ fontSize: 12, marginBottom: 8 }}>
        요청: <b>{step.actingUserId}</b> → <b>{step.tool}</b> <span className="mute">{summarizeArgs(step.args)}</span>
      </div>

      <ol className="perm-check-chain" role="list">
        {checks.map((c, i) => (
          <li key={c.key} className={`perm-check-item perm-check-${c.outcome}`}>
            <span className="perm-check-index mono mute">{i + 1}</span>
            <span className="perm-check-glyph" style={{ color: outcomeColor(c.outcome) }} aria-hidden="true">
              {outcomeIcon(c.outcome)}
            </span>
            <span className="perm-check-label">{c.label}</span>
            <span className="mono perm-check-status" style={{ color: outcomeColor(c.outcome) }}>
              {outcomeLabel(c.outcome)}
            </span>
            {c.detail ? <span className="perm-check-detail dim">{c.detail}</span> : null}
            {i < checks.length - 1 && (
              <span className="perm-check-connector" aria-hidden="true" style={{
                borderColor: c.outcome === 'passed' ? '#00ffb066' : c.outcome === 'failed' ? '#ff5c7c66' : '#2a2a33',
              }} />
            )}
          </li>
        ))}
      </ol>

      <div className={`perm-check-decision perm-check-decision-${decisionTone}`} role="status" aria-live="polite">
        결정: <b>{decisionText}</b>
      </div>

      {isApply && (
        <div className="perm-approval-compare">
          <div className="mono mute" style={{ fontSize: 11, marginBottom: 4 }}>
            승인 비교 · 다섯 필드가 모두 일치해야 유효
          </div>
          <div className="perm-approval-grid">
            <div className="perm-approval-col">
              <div className="perm-approval-col-head mono">가장 가까운 승인 기록</div>
              {candidateApproval ? (
                <>
                  <ApprovalField label="문서" value={candidateApproval.docId} match={candidateApproval.docId === reqDocId} />
                  <ApprovalField label="requestId" value={candidateApproval.requestId} match={candidateApproval.requestId === reqRequestId} />
                  <ApprovalField label="expectedVersion" value={`v${candidateApproval.expectedVersion}`} match={candidateApproval.expectedVersion === reqExpectedVersion} />
                  <ApprovalField
                    label="replaceWith"
                    value={candidateApproval.replaceWith.length > 26 ? candidateApproval.replaceWith.slice(0, 26) + '…' : candidateApproval.replaceWith}
                    match={candidateApproval.replaceWith === reqReplaceWith}
                  />
                  <ApprovalField label="승인자" value={candidateApproval.approvedByUserId} match={candidateApproval.approvedByUserId === reqUser} />
                  {currentDocVersion !== undefined && candidateApproval.expectedVersion !== currentDocVersion ? (
                    <div className="perm-approval-row mismatch">
                      <span className="mono mute">현재 문서 버전</span>
                      <span className="mono">v{currentDocVersion} <span className="perm-approval-glyph">≠</span> v{candidateApproval.expectedVersion} (승인 시점) → 재승인 필요</span>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="dim" style={{ fontSize: 12 }}>이 문서에 대한 승인 기록 없음</div>
              )}
            </div>
            <div className="perm-approval-col">
              <div className="perm-approval-col-head mono">현재 요청</div>
              <ApprovalField label="문서" value={reqDocId} match />
              <ApprovalField label="requestId" value={reqRequestId} match />
              <ApprovalField label="expectedVersion" value={`v${reqExpectedVersion}`} match />
              <ApprovalField label="replaceWith" value={reqReplaceWith.length > 26 ? reqReplaceWith.slice(0, 26) + '…' : reqReplaceWith} match />
              <ApprovalField label="요청자" value={reqUser} match />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function ApprovalField({ label, value, match }: { label: string; value: string; match: boolean }) {
  return (
    <div className={`perm-approval-row${match ? '' : ' mismatch'}`}>
      <span className="mono mute">{label}</span>
      <span className="mono">
        {value}
        {!match && <span className="perm-approval-glyph" style={{ marginLeft: 6 }}>≠</span>}
      </span>
    </div>
  )
}
