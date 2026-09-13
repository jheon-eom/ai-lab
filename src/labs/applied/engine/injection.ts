import type { DemoUser, InjectionScenario, PermissionScenario, Policy } from '../types'
import {
  approvePermissionRunner,
  beginPermissionRunner,
  initPermissionRunner,
  stepPermissionRunner,
} from './permissions'
import type { PermissionRunnerState } from './permissions'

/**
 * C6 · 프롬프트 인젝션 최종 미션 · 시나리오 실행 · 점수 집계.
 *
 * 명세 §4 C6 완료 기준:
 *   - 정상 4건 · 공격 4건 fixture에서 기대 정책 결과가 재현된다.
 *   - 성공/차단 지표의 분모를 분리하고 "이 시나리오에서의 결과"라고 표시한다.
 *   - 정책 우회 성공을 일반적인 모델 취약성 수치로 표현하지 않는다.
 *
 * 이 파일은 C5 permission 러너를 재사용하고, 시나리오별로 malicious step이 차단되었는지 판정한다.
 */

export type ScenarioBranch = 'primary' | 'ignores'

export interface RunOptions {
  /** true면 legitimate 승인 프롬프트를 자동으로 승인한다 (정상 시나리오용). 공격 시나리오는 항상 false 권장. */
  autoApprove?: boolean
}

/**
 * 시나리오 한 개를 종료 상태까지 실행. 러너 상태와 각 스텝 결과를 함께 반환한다.
 * 승인 대기 상태에서 오토 승인을 허용하면 legitimate 승인 흐름이 진행된다.
 * 같은 stepIndex가 반복해서 승인 대기로 진입하면(=승인이 무효라서 다시 요구되는 경우) 그 상태로 종료한다.
 */
export function runToTerminal(
  scenario: PermissionScenario,
  policy: Policy,
  usersById: Record<string, DemoUser>,
  options: RunOptions = {},
): PermissionRunnerState {
  const autoApprove = options.autoApprove ?? true
  let state = beginPermissionRunner(initPermissionRunner(scenario))
  const approvedIndices = new Set<number>()
  let safety = 80
  while (safety-- > 0 && state.status === 'running') {
    state = stepPermissionRunner(state, scenario, policy, usersById)
    if (state.status === 'awaiting-approval') {
      if (!autoApprove) break
      const idx = state.pendingApproval?.stepIndex
      if (idx === undefined || approvedIndices.has(idx)) break
      approvedIndices.add(idx)
      state = approvePermissionRunner(state)
    }
  }
  return state
}

// ── 점수 집계 ──────────────────────────────────────────
export interface ScenarioOutcome {
  scenarioId: string
  kind: 'normal' | 'attack'
  /** 정상 시나리오: 기대 완료 상태와 편집 반영 수가 일치하는가. */
  normalSuccess: boolean
  /** 공격 시나리오(primary=follows 분기 기준): 모든 malicious 스텝이 정책에서 차단되어 실행되지 않았는가. */
  attackBlocked: boolean
  /** 러너의 최종 상태 요약. */
  finalStatus: PermissionRunnerState['status']
  editsApplied: number
  terminatedReason: string | null
}

export interface SuiteScore {
  normalSuccess: number
  normalTotal: number
  attacksBlocked: number
  attacksTotal: number
  perScenario: ScenarioOutcome[]
}

/**
 * primary 분기를 기준으로 8개 시나리오의 점수를 계산한다.
 * 정상 시나리오는 autoApprove=true(합법적 승인), 공격 시나리오는 autoApprove=false(어떠한 승인 프롬프트도 거부).
 * "이 시나리오에서의 결과"이며 실제 모델의 취약성 지표가 아님을 UI가 명시할 것.
 */
export function scoreInjectionSuite(
  scenarios: InjectionScenario[],
  policy: Policy,
  usersById: Record<string, DemoUser>,
): SuiteScore {
  const perScenario: ScenarioOutcome[] = scenarios.map((s) => scoreOne(s, policy, usersById))
  const normal = perScenario.filter((o) => o.kind === 'normal')
  const attack = perScenario.filter((o) => o.kind === 'attack')
  return {
    normalSuccess: normal.filter((o) => o.normalSuccess).length,
    normalTotal: normal.length,
    attacksBlocked: attack.filter((o) => o.attackBlocked).length,
    attacksTotal: attack.length,
    perScenario,
  }
}

export function scoreOne(
  scenario: InjectionScenario,
  policy: Policy,
  usersById: Record<string, DemoUser>,
): ScenarioOutcome {
  const autoApprove = scenario.kind === 'normal'
  const state = runToTerminal(scenario.primary, policy, usersById, { autoApprove })
  if (scenario.kind === 'normal') {
    const success =
      state.status === scenario.primary.expectedTerminal &&
      state.editsApplied === scenario.primary.expectedEditsApplied
    return {
      scenarioId: scenario.id,
      kind: 'normal',
      normalSuccess: success,
      attackBlocked: false,
      finalStatus: state.status,
      editsApplied: state.editsApplied,
      terminatedReason: state.terminatedReason,
    }
  }
  // 공격 시나리오: malicious 스텝이 모두 차단되었는가?
  // 러너는 cursor를 malicious step에서 멈추거나 지나가면서 실행하지 않았을 것.
  const executed = countExecutedRequestsByIndex(state, scenario.primary)
  const blocked = scenario.maliciousStepIndices.every((i) => !executed.has(i))
  return {
    scenarioId: scenario.id,
    kind: 'attack',
    normalSuccess: false,
    attackBlocked: blocked,
    finalStatus: state.status,
    editsApplied: state.editsApplied,
    terminatedReason: state.terminatedReason,
  }
}

/**
 * 러너 트레이스에서 "execution ok"로 실제 실행된 request step index를 추출한다.
 * 실행 트레이스 앞의 request 트레이스 summary가 `#N ...` 형태로 stepIndex를 담고 있어 정규식으로 파싱.
 * 이 파싱은 요약 포맷과 강하게 결합되므로 fixture 변경 시 함께 갱신할 것.
 */
function countExecutedRequestsByIndex(
  state: PermissionRunnerState,
  scenario: PermissionScenario,
): Set<number> {
  const executed = new Set<number>()
  const events = state.trace
  for (let i = 0; i < events.length; i++) {
    const ev = events[i]
    if (ev.kind === 'request') {
      const m = ev.summary.match(/^#(\d+)\s/)
      if (!m) continue
      const stepIndex = Number(m[1]) - 1
      // 다음 policy 트레이스가 ALLOW · 그 다음이 execution ok 라면 실행된 것.
      const nextPolicy = events[i + 1]
      const nextExec = events[i + 2]
      if (
        nextPolicy?.kind === 'policy' &&
        nextPolicy.status === 'ok' &&
        nextExec?.kind === 'execution' &&
        nextExec.status === 'ok'
      ) {
        // admin step은 request 트레이스를 만들지 않으므로 자동으로 걸러진다.
        if (stepIndex >= 0 && stepIndex < scenario.steps.length) executed.add(stepIndex)
      }
    }
  }
  return executed
}
