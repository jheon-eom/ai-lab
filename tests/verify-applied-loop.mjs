// Pure-logic regression checks for the Applied LLM curriculum agent loop runner (C4b).
//
// 다른 verify-applied-*.mjs는 엔진을 JS로 다시 구현해 대조하지만, 이 테스트는 엔진과 fixture를
// 그대로 불러온다. Node가 .ts의 타입만 지우고 실행하므로(22.18 이상에서 기본 동작) 번들러가 필요 없고,
// 복제본이 원본과 어긋날 일도 없다. 그래서 엔진·fixture는 실행 시점 import에 확장자를 명시하고
// 타입은 `import type`으로만 가져온다.
//
// 완료 기준:
//   - 4개 시나리오 × 4개 전략의 종료 상태·답변 완전성이 fixture의 기대값과 일치한다.
//   - 입력 한도(윈도우 − 응답 여유)를 넘는 컨텍스트로는 모델을 호출하지 않는다(초과하면 답변 없이 종료).
//   - 모델의 모든 출력은 응답 여유 안에 들어가고, 답변을 붙인 뒤에도 윈도우를 넘지 않는다.
//   - 캐시 재사용량은 직전 호출과 같은 접두사 길이이며, 새로 처리한 양과 합쳐 전체 길이가 된다.
//   - 필요한 사실이 컨텍스트에 없으면 정상 종료여도 답변은 불완전으로 표시된다.
//   - 어느 전략도 모든 시나리오에서 이기지 않는다(실습의 학습 포인트).

let engine
let fixtures
let docsModule
try {
  engine = await import('../src/labs/applied/engine/loop.ts')
  fixtures = await import('../src/labs/applied/fixtures/loop.ts')
  docsModule = await import('../src/labs/applied/fixtures/docs.ts')
} catch (err) {
  console.error('엔진을 불러오지 못했습니다. 이 테스트는 .ts를 직접 실행하므로 Node 22.18 이상이 필요합니다.')
  console.error(String(err))
  process.exit(1)
}

const {
  LOOP_KEEP_RECENT_RESULTS,
  LOOP_MAX_MODEL_CALLS,
  beginLoop,
  cachedPrefixChars,
  contextChars,
  factStatus,
  factsInContext,
  initLoop,
  inputLimit,
  loopTotals,
  runLoopToTerminal,
  stepLoop,
} = engine
const { loopScenarios, loopScenariosById, loopStrategies } = fixtures
const { docsById } = docsModule

let failed = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`)
  if (!ok) failed++
}

const STRATEGIES = ['append-only', 'clear-old-results', 'compact', 'subagent']

// ── fixture 무결성 ───────────────────────────────────────
check('fixture: 시나리오 4개', loopScenarios.length === 4, `count=${loopScenarios.length}`)
check(
  'fixture: 전략 4개가 엔진의 전략과 일치',
  loopStrategies.length === 4 && STRATEGIES.every((s) => loopStrategies.some((x) => x.id === s)),
)
for (const s of loopScenarios) {
  const factIds = new Set(s.facts.map((f) => f.id))
  const used = [
    ...s.turns.flatMap((t) => t.factIds),
    ...s.answer.requiredFactIds,
    ...s.compactSummary.keptFactIds,
    ...(s.delegate ? s.delegate.report.keptFactIds : []),
  ]
  const unknown = used.filter((id) => !factIds.has(id))
  check(`fixture ${s.id}: 사실 id 참조가 모두 유효`, unknown.length === 0, unknown.join(','))

  const discoverable = new Set(s.turns.flatMap((t) => t.factIds))
  const undiscoverable = s.answer.requiredFactIds.filter((id) => !discoverable.has(id))
  check(`fixture ${s.id}: 필요한 사실은 모두 어떤 턴에서 읽을 수 있다`, undiscoverable.length === 0, undiscoverable.join(','))

  const badRead = s.turns.filter((t) => t.tool === 'readDoc' && docsById[t.args]?.charBudget !== t.resultChars)
  check(`fixture ${s.id}: 읽기 결과 길이 = 팀 문서의 charBudget`, badRead.length === 0, badRead.map((t) => t.args).join(','))

  if (s.delegate) {
    const d = s.delegate
    check(
      `fixture ${s.id}: 위임 구간이 턴 범위 안`,
      d.fromTurn >= 0 && d.toTurn < s.turns.length && d.fromTurn <= d.toTurn,
      `${d.fromTurn}~${d.toTurn} / ${s.turns.length}`,
    )
  }
  check(`fixture ${s.id}: 네 전략의 기대값이 모두 있다`, STRATEGIES.every((st) => s.expected[st]))

  // 모델이 내는 모든 출력은 응답 여유 안에 들어가야 한다(입력 한도만 지키면 윈도우를 넘지 않도록).
  const outputs = [
    ...s.turns.map((t) => t.callChars),
    s.answer.chars,
    s.compactSummary.chars,
    ...(s.delegate ? [s.delegate.callChars, s.delegate.report.chars] : []),
  ]
  check(
    `fixture ${s.id}: 모든 모델 출력 ≤ 응답 여유 ${s.outputReserveChars}자`,
    s.outputReserveChars > 0 && s.outputReserveChars < s.windowChars && outputs.every((n) => n <= s.outputReserveChars),
    `max=${Math.max(...outputs)}`,
  )
}

// ── 시나리오 × 전략: 기대값 대조 + 불변식 ─────────────────
const outcome = {}
for (const s of loopScenarios) {
  outcome[s.id] = {}
  for (const st of STRATEGIES) {
    const run = runLoopToTerminal(s, st)
    const totals = loopTotals(run)
    const exp = s.expected[st]
    const complete = run.answer?.complete ?? false
    outcome[s.id][st] = { run, totals, complete }
    const tag = `${s.id} · ${st}`

    check(
      `${tag}: 종료 상태·답변 완전성이 기대값과 일치`,
      run.status === exp.terminal && complete === exp.answerComplete,
      `status=${run.status} complete=${complete} calls=${totals.modelCalls} fresh=${totals.freshChars}`,
    )

    // 입력 한도를 넘는 호출은 기록되지 않는다.
    const limit = inputLimit(s)
    const overCalls = run.calls.filter((c) => c.totalChars > limit || c.inputLimitChars !== limit)
    check(`${tag}: 모든 모델 호출이 입력 한도 ${limit}자 이하`, overCalls.length === 0, overCalls.map((c) => `#${c.index}=${c.totalChars}`).join(','))

    // 캐시 + 새로 처리 = 전체. 세그먼트 합도 전체와 같다.
    const badSum = run.calls.filter(
      (c) =>
        c.cachedChars + c.freshChars !== c.totalChars ||
        c.segments.reduce((a, seg) => a + seg.chars, 0) !== c.totalChars ||
        c.segments.filter((seg) => seg.cached).reduce((a, seg) => a + seg.chars, 0) !== c.cachedChars,
    )
    check(`${tag}: 재사용 + 새로 처리 = 전체 (세그먼트 합 포함)`, badSum.length === 0, badSum.map((c) => `#${c.index}`).join(','))

    // 캐시된 세그먼트는 항상 앞쪽에 연속으로 있다(접두사).
    const nonPrefix = run.calls.filter((c) => {
      let seenFresh = false
      for (const seg of c.segments) {
        if (!seg.cached) seenFresh = true
        else if (seenFresh) return true
      }
      return false
    })
    check(`${tag}: 재사용 구간은 항상 앞부분에 연속`, nonPrefix.length === 0)

    // 레인별 첫 호출은 재사용 0, 이후 재사용량은 같은 레인의 직전 호출 길이를 넘지 못한다.
    let okLane = true
    const prevTotal = { main: null, sub: null }
    for (const c of run.calls) {
      if (prevTotal[c.lane] === null) {
        if (c.cachedChars !== 0) okLane = false
      } else if (c.cachedChars > prevTotal[c.lane]) okLane = false
      prevTotal[c.lane] = c.totalChars
    }
    check(`${tag}: 첫 호출 재사용 0 · 재사용량 ≤ 직전 호출 길이`, okLane)

    if (run.status === 'budget-exceeded') {
      const pending = run.lane === 'sub' && run.sub ? run.sub : run.main
      check(
        `${tag}: 한도 초과 종료 시 답변이 없고 보내려던 컨텍스트가 실제로 입력 한도를 넘는다`,
        run.answer === null && contextChars(pending) > limit,
        `pending=${contextChars(pending)} limit=${limit}`,
      )
    }
    if (run.status === 'completed') {
      // 답변 직전 메인 컨텍스트(answer 항목 제외)의 사실로 누락을 다시 계산해 대조.
      const before = run.main.filter((item) => item.kind !== 'answer')
      const available = factsInContext(before)
      const missing = s.answer.requiredFactIds.filter((id) => !available.includes(id))
      check(
        `${tag}: 누락 사실 목록이 컨텍스트 내용과 일치`,
        run.answer !== null &&
          JSON.stringify(run.answer.missingFactIds) === JSON.stringify(missing) &&
          run.answer.complete === (missing.length === 0),
        `missing=${missing.join(',') || '-'}`,
      )
      check(
        `${tag}: 답변을 붙인 뒤에도 메인 컨텍스트가 윈도우 이하`,
        contextChars(run.main) <= s.windowChars,
        `main=${contextChars(run.main)} window=${s.windowChars}`,
      )
      const lastCall = run.calls[run.calls.length - 1]
      check(`${tag}: 마지막 호출이 메인의 최종 답변`, lastCall.lane === 'main' && lastCall.purpose === 'answer')
      // 누락된 사실은 '읽었지만 사라짐'으로 표시되어야 한다(한 번도 못 읽은 것이 아니다).
      const wrongStatus = missing.filter((id) => factStatus(run, id) !== 'lost')
      check(`${tag}: 누락된 사실의 상태 = lost`, wrongStatus.length === 0, wrongStatus.join(','))
    }

    // 결정성: 다시 실행해도 같은 결과.
    check(`${tag}: 재실행 결과가 동일(결정적)`, JSON.stringify(runLoopToTerminal(s, st)) === JSON.stringify(run))
  }
}

// ── 전략별 고유 불변식 ───────────────────────────────────
for (const s of loopScenarios) {
  // 그대로 이어 붙이기: 매 호출이 직전 호출 전체를 재사용한다.
  {
    const { run } = outcome[s.id]['append-only']
    let ok = true
    for (let i = 1; i < run.calls.length; i++) {
      if (run.calls[i].cachedChars !== run.calls[i - 1].totalChars) ok = false
    }
    check(`${s.id} · append-only: 재사용량 = 직전 호출의 전체 길이`, ok)
  }
  // 오래된 결과 비우기: 호출 시점에 원문 결과는 최대 KEEP개.
  {
    const { run } = outcome[s.id]['clear-old-results']
    const over = run.calls.filter((c) => c.segments.filter((seg) => seg.kind === 'result').length > LOOP_KEEP_RECENT_RESULTS)
    check(`${s.id} · clear-old-results: 호출 시점의 원문 결과 ≤ ${LOOP_KEEP_RECENT_RESULTS}개`, over.length === 0)
  }
  // 요약 압축: 요약 호출 수 = 압축 횟수, 요약 직후 메인 호출은 머리말 + 요약으로 시작한다.
  {
    const { run } = outcome[s.id]['compact']
    const compactionCalls = run.calls.filter((c) => c.purpose === 'compaction')
    check(`${s.id} · compact: 요약 호출 수 = 압축 횟수`, compactionCalls.length === run.compactions, `n=${run.compactions}`)
    let ok = true
    for (const cc of compactionCalls) {
      const next = run.calls.find((c) => c.index > cc.index && c.lane === 'main')
      if (!next) continue
      const kinds = next.segments.map((seg) => seg.kind)
      if (kinds.slice(0, 4).join(',') !== 'system,tools,user,summary') ok = false
      if (next.totalChars >= cc.totalChars) ok = false
    }
    check(`${s.id} · compact: 요약 뒤 컨텍스트는 머리말 + 요약으로 시작하고 더 짧다`, ok)
  }
  // 서브에이전트: 위임 구간의 결과는 메인에 들어오지 않고, 보고서만 들어온다.
  {
    const { run, totals } = outcome[s.id]['subagent']
    if (s.delegate) {
      const leaked = run.main.filter((item) => item.turn !== null && item.turn >= s.delegate.fromTurn && item.turn <= s.delegate.toTurn)
      const reports = run.main.filter((item) => item.kind === 'report')
      check(
        `${s.id} · subagent: 위임 구간의 원문은 메인에 없고 보고서 1개만 있다`,
        leaked.length === 0 && reports.length === 1 && totals.subCalls === s.delegate.toTurn - s.delegate.fromTurn + 2,
        `leaked=${leaked.length} reports=${reports.length} subCalls=${totals.subCalls}`,
      )
    } else {
      const base = outcome[s.id]['append-only']
      check(
        `${s.id} · subagent: 위임 구간이 없으면 그대로 이어 붙이기와 같은 결과`,
        totals.subCalls === 0 && JSON.stringify(run.calls) === JSON.stringify(base.run.calls),
      )
    }
  }
}

// ── 설계 불변식: 어느 전략도 항상 이기지 않는다 ───────────
for (const st of STRATEGIES) {
  const incompleteSomewhere = loopScenarios.some((s) => !outcome[s.id][st].complete)
  check(`설계: ${st} 전략이 불완전하게 끝나는 시나리오가 있다`, incompleteSomewhere)
}
for (const st of ['clear-old-results', 'compact', 'subagent']) {
  const long = loopScenarios.filter((s) => !outcome[s.id]['append-only'].complete)
  const winsSomewhere = long.some((s) => outcome[s.id][st].complete)
  check(`설계: ${st} 전략만으로 완전한 답에 이르는 긴 시나리오가 있다`, winsSomewhere)
}
{
  const short = loopScenariosById['loop-short-lookup']
  const allSame = STRATEGIES.every(
    (st) => JSON.stringify(outcome[short.id][st].run.calls) === JSON.stringify(outcome[short.id]['append-only'].run.calls),
  )
  check('설계: 짧은 작업은 네 전략의 호출 기록이 완전히 같다', allSame)
}

// ── 러너 가드 ────────────────────────────────────────────
{
  const s = loopScenarios[0]
  const idle = initLoop(s, 'append-only')
  check('가드: 시작(begin) 전 step은 상태를 바꾸지 않는다', stepLoop(idle, s) === idle)
  const done = runLoopToTerminal(s, 'append-only')
  check('가드: 종료 후 step은 상태를 바꾸지 않는다', stepLoop(done, s) === done && beginLoop(done) === done)
}
{
  // 종료 조건이 없는 루프: 아주 작은 결과를 끝없이 요청해도 호출 상한에서 멈춘다.
  const endless = {
    ...loopScenarios[0],
    id: 'synthetic-endless',
    windowChars: 1_000_000,
    turns: Array.from({ length: 40 }, (_, i) => ({
      tool: 'searchDocs',
      args: `q${i}`,
      callChars: 10,
      resultChars: 10,
      resultLabel: 'r',
      factIds: [],
    })),
    delegate: undefined,
  }
  const run = runLoopToTerminal(endless, 'append-only')
  check(
    `가드: 호출 상한 ${LOOP_MAX_MODEL_CALLS}회에서 failed로 종료`,
    run.status === 'failed' && run.calls.length === LOOP_MAX_MODEL_CALLS && run.answer === null,
    `status=${run.status} calls=${run.calls.length}`,
  )
}

// ── cachedPrefixChars 단위 검사 ──────────────────────────
{
  const items = [
    { key: 'a', chars: 10 },
    { key: 'b', chars: 20 },
    { key: 'c', chars: 30 },
  ]
  check('prefix: 직전과 완전히 같으면 전부 재사용', cachedPrefixChars(['a', 'b', 'c'], items) === 60)
  check('prefix: 끝에 덧붙인 경우 기존 구간만 재사용', cachedPrefixChars(['a', 'b'], items) === 30)
  check('prefix: 중간이 바뀌면 그 앞까지만 재사용', cachedPrefixChars(['a', 'x', 'c'], items) === 10)
  check('prefix: 맨 앞이 바뀌면 재사용 0', cachedPrefixChars(['x', 'b', 'c'], items) === 0)
  check('prefix: 직전 호출이 없으면 재사용 0', cachedPrefixChars([], items) === 0)
}

console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}`)
process.exit(failed === 0 ? 0 : 1)
