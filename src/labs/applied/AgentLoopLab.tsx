import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loopScenarios, loopScenariosById, loopStrategies } from './fixtures'
import {
  LOOP_COMPACT_RATIO,
  LOOP_KEEP_RECENT_RESULTS,
  LOOP_MAX_MODEL_CALLS,
  beginLoop,
  contextChars,
  factStatus,
  initLoop,
  inputLimit,
  isLoopTerminal,
  loopTotals,
  runLoopToTerminal,
  stepLoop,
} from './engine'
import { ComputedBadge, PrewrittenBadge, SimulationBadge } from './components'
import type {
  LoopCallPurpose,
  LoopCallSegment,
  LoopContextItem,
  LoopFactStatus,
  LoopRunnerState,
} from './engine'
import type { LoopItemKind, LoopScenario, LoopStrategy } from './types'

/**
 * C4b · AgentLoopLab
 *
 * 한 스텝 = 모델 호출 1회. 학습자가 시나리오와 컨텍스트 관리 전략을 고르고 루프를 진행하면,
 * 호출마다 컨텍스트가 얼마나 찼는지·그중 얼마가 직전 호출과 같아 재사용됐는지·필요한 사실이
 * 아직 남아 있는지를 본다. 모델의 요청 순서와 요약·보고서 내용은 fixture(사전 작성)이고,
 * 길이·입력 한도 검사·접두사 재사용·사실 추적은 엔진이 실제로 계산한다.
 */

const AUTO_PLAY_INTERVAL_MS = 800

const KIND_META: Record<LoopItemKind, { label: string; color: string }> = {
  system: { label: '시스템 프롬프트', color: '#6f7087' },
  tools: { label: '도구 정의', color: '#9a9aa8' },
  user: { label: '사용자 요청·작업 지시', color: '#61bffd' },
  call: { label: '모델의 도구 요청', color: '#7c5cff' },
  result: { label: '도구 결과', color: '#00ffb0' },
  stub: { label: '비워진 결과', color: '#3a3a46' },
  summary: { label: '요약', color: '#ffb84d' },
  report: { label: '서브에이전트 보고서', color: '#ff8c5a' },
  answer: { label: '최종 답변', color: '#e8e8ee' },
}
const LEGEND_KINDS: LoopItemKind[] = ['system', 'tools', 'user', 'call', 'result', 'stub', 'summary', 'report']

const PURPOSE_LABEL: Record<LoopCallPurpose, string> = {
  'tool-call': '도구 요청',
  answer: '최종 답변',
  compaction: '요약 작성',
  delegate: '위임',
  report: '보고서 작성',
}

type Tone = 'idle' | 'running' | 'ok' | 'fail' | 'cancel'

function statusTone(state: LoopRunnerState): { text: string; tone: Tone } {
  switch (state.status) {
    case 'idle':
      return { text: '대기 중', tone: 'idle' }
    case 'running':
      return { text: state.lane === 'sub' ? '서브에이전트 실행 중' : '실행 중', tone: 'running' }
    case 'completed':
      return state.answer?.complete
        ? { text: '답변 완료 · 사실 모두 있음', tone: 'ok' }
        : { text: '답변 완료 · 사실 누락', tone: 'cancel' }
    case 'budget-exceeded':
      return { text: '입력 한도 초과', tone: 'fail' }
    case 'failed':
      return { text: '실패로 종료', tone: 'fail' }
    default:
      return { text: state.status, tone: 'idle' }
  }
}

function factStatusLabel(status: LoopFactStatus): { text: string; glyph: string; tone: 'ok' | 'fail' | 'mute' } {
  switch (status) {
    case 'in-context':
      return { text: '컨텍스트에 있음', glyph: '✓', tone: 'ok' }
    case 'lost':
      return { text: '읽었지만 사라짐', glyph: '✗', tone: 'fail' }
    default:
      return { text: '아직 읽지 않음', glyph: '·', tone: 'mute' }
  }
}

export function AgentLoopLab() {
  const [scenarioId, setScenarioId] = useState<string>(loopScenarios[0].id)
  const [strategy, setStrategy] = useState<LoopStrategy>('append-only')
  const [state, setState] = useState<LoopRunnerState>(() => initLoop(loopScenarios[0], 'append-only'))
  const [autoPlay, setAutoPlay] = useState<boolean>(false)
  const [showCompare, setShowCompare] = useState<boolean>(false)
  const autoTimer = useRef<number | null>(null)

  const scenario = loopScenariosById[scenarioId]

  // 시나리오·전략 전환은 이벤트 핸들러에서 러너를 명시적으로 새로 만든다.
  const changeScenario = useCallback(
    (id: string) => {
      setAutoPlay(false)
      setShowCompare(false)
      setScenarioId(id)
      setState(initLoop(loopScenariosById[id], strategy))
    },
    [strategy],
  )
  const changeStrategy = useCallback(
    (next: LoopStrategy) => {
      setAutoPlay(false)
      setStrategy(next)
      setState(initLoop(scenario, next))
    },
    [scenario],
  )
  const doReset = useCallback(() => {
    setAutoPlay(false)
    setState(initLoop(scenario, strategy))
  }, [scenario, strategy])

  const doStep = useCallback(() => {
    setState((prev) => stepLoop(beginLoop(prev), scenario))
  }, [scenario])

  const terminal = isLoopTerminal(state.status)
  const shouldAutoPlay = autoPlay && !terminal
  useEffect(() => {
    if (!shouldAutoPlay) {
      if (autoTimer.current !== null) {
        window.clearTimeout(autoTimer.current)
        autoTimer.current = null
      }
      return
    }
    autoTimer.current = window.setTimeout(() => {
      setState((prev) => stepLoop(beginLoop(prev), scenario))
    }, AUTO_PLAY_INTERVAL_MS)
    return () => {
      if (autoTimer.current !== null) {
        window.clearTimeout(autoTimer.current)
        autoTimer.current = null
      }
    }
  }, [shouldAutoPlay, state, scenario])

  const totals = useMemo(() => loopTotals(state), [state])
  const label = statusTone(state)
  const windowChars = scenario.windowChars
  const limitChars = inputLimit(scenario)
  const reserveChars = scenario.outputReserveChars
  const mainChars = contextChars(state.main)
  const subChars = state.sub ? contextChars(state.sub) : 0

  // 입력 한도 초과로 끝났을 때, 보내지 못한 컨텍스트를 막대로 함께 보여준다.
  const blocked = useMemo(() => {
    if (state.status !== 'budget-exceeded') return null
    const items = state.lane === 'sub' && state.sub ? state.sub : state.main
    return {
      lane: state.lane,
      total: contextChars(items),
      segments: items.map<LoopCallSegment>((item) => ({
        kind: item.kind,
        label: item.label,
        chars: item.chars,
        cached: false,
      })),
    }
  }, [state])

  // 막대 길이 기준 = 윈도우 전체. 입력 한도선 오른쪽은 모델 출력을 위해 비워 둔 자리(응답 여유)다.
  const scale = Math.max(windowChars, blocked ? blocked.total : 0)
  const limitPct = (limitChars / scale) * 100
  const reservePct = (reserveChars / scale) * 100

  const comparison = useMemo(
    () =>
      showCompare
        ? loopStrategies.map((s) => {
            const run = runLoopToTerminal(scenario, s.id)
            return { strategy: s, run, totals: loopTotals(run) }
          })
        : [],
    [showCompare, scenario],
  )

  const delegate = scenario.delegate
  const delegationActive = strategy === 'subagent' && !!delegate

  return (
    <div className="tool-lab loop-lab">
      {/* 1 · 시나리오 */}
      <div className="tool-scenario-row" role="radiogroup" aria-label="루프 시나리오">
        {loopScenarios.map((s) => {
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

      {/* 2 · 컨텍스트 관리 전략 */}
      <div className="loop-strategy-block">
        <div className="mono mute loop-block-label">컨텍스트 관리 전략 · 하나를 고르면 처음부터 다시 시작합니다</div>
        <div className="loop-strategy-row" role="radiogroup" aria-label="컨텍스트 관리 전략">
          {loopStrategies.map((s) => {
            const active = s.id === strategy
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`loop-strategy-chip${active ? ' active' : ''}`}
                onClick={() => changeStrategy(s.id)}
              >
                <span className="loop-strategy-chip-title">{s.label}</span>
                <span className="loop-strategy-chip-hint">{s.summary}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 3 · 조작 */}
      <div className="tool-controls">
        <button type="button" className="primary" onClick={doStep} disabled={terminal}>
          모델 호출 1회 진행 ▸
        </button>
        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          disabled={terminal}
          className={shouldAutoPlay ? 'primary' : ''}
        >
          {shouldAutoPlay ? '자동 재생 정지' : '자동 재생 ▶'}
        </button>
        <button type="button" onClick={doReset} className="ghost">
          초기화
        </button>
        <span className={`tool-status tool-status-${label.tone}`} role="status" aria-live="polite">
          {label.text}
        </span>
        <span className="mono mute" style={{ fontSize: 11 }}>
          모델 호출 {totals.modelCalls} / {LOOP_MAX_MODEL_CALLS} · 입력 한도 {limitChars}자
        </span>
      </div>

      {state.terminatedReason && terminal ? (
        <div className={`tool-terminal tool-terminal-${label.tone}`} role="status">
          <b>{label.text}.</b> {state.terminatedReason}
        </div>
      ) : null}

      {/* 4 · 호출별 컨텍스트 막대 */}
      <section className="tool-panel" aria-labelledby="loop-calls-title">
        <div className="tool-panel-head">
          <div className="tool-panel-title" id="loop-calls-title">모델 호출마다 다시 보내는 컨텍스트</div>
          <ComputedBadge ariaLabel="컨텍스트 길이와 캐시 재사용량은 실제 코드로 계산" />
        </div>
        <div className="tool-panel-hint">
          막대 하나가 모델 호출 1회에 입력된 전체 컨텍스트입니다. 칸 전체가 윈도우({windowChars}자)이고,
          세로선은 <b>입력 한도</b>({limitChars}자)입니다. 그 오른쪽 {reserveChars}자는 모델의 출력을 위해 비워 둔 자리입니다.
          빗금 친 구간은 직전 호출과 앞부분이 같아 <b>캐시로 재사용</b>된 부분이고, 진한 구간은 <b>새로 처리</b>한 부분입니다.
          재사용돼도 윈도우는 그대로 차지합니다.
        </div>
        <ul className="loop-legend" aria-label="막대 색 범례">
          {LEGEND_KINDS.map((kind) => (
            <li key={kind}>
              <span className="loop-legend-swatch" style={{ backgroundColor: KIND_META[kind].color }} aria-hidden="true" />
              {KIND_META[kind].label}
            </li>
          ))}
        </ul>

        {state.calls.length === 0 ? (
          <div className="dim loop-empty">
            아직 모델을 호출하지 않았습니다. 진행하기 전에 예측해 보세요: 이 전략으로 답변까지 갈 수 있을까요, 그리고 필요한 사실이 끝까지 남을까요?
          </div>
        ) : (
          <ol className="loop-call-list">
            {state.calls.map((call) => (
              <li key={call.index} className={`loop-call loop-call-${call.lane}`}>
                <div className="mono loop-call-head">
                  <span className="loop-call-index">#{call.index}</span>
                  <span className={`loop-call-lane loop-call-lane-${call.lane}`}>
                    {call.lane === 'main' ? '메인' : '서브에이전트'}
                  </span>
                  <span>{PURPOSE_LABEL[call.purpose]}</span>
                </div>
                <ContextBar segments={call.segments} total={call.totalChars} scale={scale} limitPct={limitPct} reservePct={reservePct} />
                <div className="mono loop-call-nums">
                  {call.totalChars} / {call.inputLimitChars}자 · 새로 처리 {call.freshChars}자 · 재사용 {call.cachedChars}자
                </div>
                {call.before.map((line, i) => (
                  <div key={i} className="loop-call-before">호출 전 · {line}</div>
                ))}
                <div className="loop-call-outcome">{call.outcome}</div>
              </li>
            ))}
            {blocked ? (
              <li className={`loop-call loop-call-${blocked.lane} loop-call-blocked`}>
                <div className="mono loop-call-head">
                  <span className="loop-call-index">✗</span>
                  <span className={`loop-call-lane loop-call-lane-${blocked.lane}`}>
                    {blocked.lane === 'main' ? '메인' : '서브에이전트'}
                  </span>
                  <span>보내지 못한 호출</span>
                </div>
                <ContextBar segments={blocked.segments} total={blocked.total} scale={scale} limitPct={limitPct} reservePct={reservePct} />
                <div className="mono loop-call-nums">
                  {blocked.total} / {limitChars}자 · 입력 한도를 {blocked.total - limitChars}자 넘음
                </div>
              </li>
            ) : null}
          </ol>
        )}
      </section>

      {/* 5 · 3열: 요청 계획 · 지금 컨텍스트 · 필요한 사실 */}
      <div className="tool-grid">
        <section className="tool-panel" aria-labelledby="loop-plan-title">
          <div className="tool-panel-head">
            <div className="tool-panel-title" id="loop-plan-title">모델 요청 계획</div>
            <PrewrittenBadge ariaLabel="모델의 요청 순서는 사전 작성 예시" />
          </div>
          <div className="tool-panel-hint">
            <b>사용자 요청.</b> {scenario.userTask}
          </div>
          <ol className="tool-plan-list">
            {scenario.turns.map((turn, i) => {
              const done = i < state.cursor
              const current = i === state.cursor && !terminal
              const delegated = delegationActive && delegate && i >= delegate.fromTurn && i <= delegate.toTurn
              return (
                <li key={i} className={`tool-plan-item${done ? ' done' : ''}${current ? ' current' : ''}`}>
                  <span className="mono tool-plan-index">#{i + 1}</span>
                  <span className="tool-plan-tool">{turn.tool}</span>
                  <span className="mono mute tool-plan-args">
                    ({turn.args}) → {turn.resultChars}자
                  </span>
                  {delegated ? <span className="chip tool-plan-tag">위임</span> : null}
                  {turn.note ? <span className="dim tool-plan-note">{turn.note}</span> : null}
                </li>
              )
            })}
            <li
              className={`tool-plan-item${state.answer ? ' done' : ''}${state.cursor >= scenario.turns.length && !terminal && state.lane === 'main' ? ' current' : ''}`}
            >
              <span className="mono tool-plan-index">끝</span>
              <span className="tool-plan-tool">답변</span>
              <span className="mono mute tool-plan-args">도구 요청 없이 답하면 루프 종료</span>
            </li>
          </ol>
          {strategy === 'subagent' && !delegate ? (
            <div className="dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
              이 시나리오에는 떼어 낼 구간이 없어, 서브에이전트 전략도 그대로 이어 붙이기와 똑같이 진행됩니다.
            </div>
          ) : null}
        </section>

        <section className="tool-panel" aria-labelledby="loop-context-title">
          <div className="tool-panel-head">
            <div className="tool-panel-title" id="loop-context-title">지금 컨텍스트에 있는 것</div>
            <ComputedBadge ariaLabel="컨텍스트 항목과 길이는 실제 코드로 계산" />
          </div>
          <div className="tool-panel-hint">
            다음 호출이 있다면 그대로 다시 입력될 항목들입니다. 길이는 교육용 문자 수이며 실제 토큰 수가 아닙니다.
          </div>
          <ContextItemList title="메인 컨텍스트" items={state.main} total={mainChars} limitChars={limitChars} flagOver={!state.answer} />
          {state.sub ? (
            <ContextItemList
              title={state.subFinished ? '서브에이전트 컨텍스트 (종료 · 메인에는 보고서만 전달됨)' : '서브에이전트 컨텍스트 (메인과 분리)'}
              items={state.sub}
              total={subChars}
              limitChars={limitChars}
              flagOver={!state.subFinished}
              sub
            />
          ) : null}
        </section>

        <section className="tool-panel" aria-labelledby="loop-facts-title">
          <div className="tool-panel-head">
            <div className="tool-panel-title" id="loop-facts-title">답에 필요한 사실</div>
            <ComputedBadge ariaLabel="사실이 컨텍스트에 남아 있는지는 실제 코드로 판정" />
          </div>
          <div className="tool-panel-hint">
            사실은 그것을 담은 항목이 메인 컨텍스트에 있을 때만 답에 쓸 수 있다고 가정합니다.
          </div>
          <ul className="loop-fact-list">
            {scenario.facts.map((fact) => {
              const required = scenario.answer.requiredFactIds.includes(fact.id)
              const info = factStatusLabel(factStatus(state, fact.id))
              return (
                <li key={fact.id} className={`loop-fact loop-fact-${info.tone}`}>
                  <span className="loop-fact-glyph" aria-hidden="true">{info.glyph}</span>
                  <span className="loop-fact-label">
                    {fact.label}
                    {required ? null : <span className="mute"> (참고)</span>}
                  </span>
                  <span className="mono loop-fact-status">{info.text}</span>
                </li>
              )
            })}
          </ul>
          <dl className="loop-totals mono">
            <div><dt>모델 호출</dt><dd>{totals.modelCalls}회{totals.subCalls > 0 ? ` (메인 ${totals.mainCalls} · 서브 ${totals.subCalls})` : ''}</dd></div>
            <div><dt>새로 처리한 입력</dt><dd>{totals.freshChars}자</dd></div>
            <div><dt>캐시로 재사용한 입력</dt><dd>{totals.cachedChars}자</dd></div>
            <div><dt>메인 입력 최대</dt><dd>{totals.peakMainChars} / {limitChars}자</dd></div>
            {state.compactions > 0 ? <div><dt>요약 압축</dt><dd>{state.compactions}회</dd></div> : null}
            {state.clearedResults > 0 ? <div><dt>비운 도구 결과</dt><dd>{state.clearedResults}개</dd></div> : null}
          </dl>
        </section>
      </div>

      {/* 6 · 종료 후 학습 포인트 */}
      {terminal ? (
        <div className="callout loop-lesson" role="note">
          <b>이 시나리오에서 볼 것.</b> {scenario.lesson}
        </div>
      ) : null}

      {/* 7 · 네 전략 비교 */}
      <section className="tool-panel" aria-labelledby="loop-compare-title">
        <div className="tool-panel-head">
          <div className="tool-panel-title" id="loop-compare-title">같은 시나리오 · 네 전략 결과 비교</div>
          <ComputedBadge ariaLabel="네 전략을 엔진으로 끝까지 실행한 결과" />
        </div>
        <div className="tool-panel-hint">
          먼저 직접 한두 전략을 돌려 예측을 확인한 뒤 펼쳐 보세요. 표는 같은 엔진으로 네 전략을 끝까지 실행한 값입니다.
        </div>
        <div>
          <button
            type="button"
            className="ghost"
            aria-expanded={showCompare}
            aria-controls="loop-compare-table"
            onClick={() => setShowCompare((v) => !v)}
          >
            {showCompare ? '비교표 접기 ▾' : '비교표 펼치기 ▸'}
          </button>
        </div>
        {showCompare ? (
          <div className="hscroll-inner" id="loop-compare-table">
            <table className="loop-compare">
              <thead>
                <tr>
                  <th scope="col">전략</th>
                  <th scope="col">종료</th>
                  <th scope="col">답변</th>
                  <th scope="col">모델 호출</th>
                  <th scope="col">새로 처리</th>
                  <th scope="col">캐시 재사용</th>
                  <th scope="col">메인 최대</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map(({ strategy: s, run, totals: t }) => (
                  <tr key={s.id} className={s.id === strategy ? 'current' : ''}>
                    <th scope="row">{s.label}</th>
                    <td>{run.status === 'completed' ? '답변까지 감' : run.status === 'budget-exceeded' ? '✗ 입력 한도 초과' : '✗ 실패'}</td>
                    <td>{answerCell(run, scenario)}</td>
                    <td className="mono">{t.modelCalls}회</td>
                    <td className="mono">{t.freshChars}자</td>
                    <td className="mono">{t.cachedChars}자</td>
                    <td className="mono">{t.peakMainChars}자</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <div className="tool-defaults dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
        <div className="hstack" style={{ gap: 8, marginBottom: 4 }}>
          <SimulationBadge ariaLabel="이 실습은 교육용 시뮬레이션" />
        </div>
        <b>교육용 기본값.</b> 윈도우 {windowChars}자 = 입력 한도 {limitChars}자 + 응답 여유 {reserveChars}자 · 최근 도구 결과 {LOOP_KEEP_RECENT_RESULTS}개 유지 · 입력 한도의 {Math.round(LOOP_COMPACT_RATIO * 100)}% 초과 시 요약 · 모델 호출 상한 {LOOP_MAX_MODEL_CALLS}회.
        실제 모델을 호출하지 않으며, 요청 순서와 요약·보고서에 남는 내용은 사전 작성 예시입니다. 실제 하네스는 윈도우가 훨씬 크고 토큰 단위로 세며,
        비운 내용을 모델이 다시 읽어 올 수도 있습니다. 여기서는 각 전략이 무엇을 얻고 무엇을 잃는지만 축소해 재현합니다.
      </div>
    </div>
  )
}

function answerCell(run: LoopRunnerState, scenario: LoopScenario): string {
  if (!run.answer) return '— 답변 없음'
  if (run.answer.complete) return '✓ 완전'
  return `△ 사실 ${run.answer.missingFactIds.length}/${scenario.answer.requiredFactIds.length}개 누락`
}

function ContextBar({
  segments,
  total,
  scale,
  limitPct,
  reservePct,
}: {
  segments: LoopCallSegment[]
  total: number
  scale: number
  limitPct: number
  reservePct: number
}) {
  return (
    <div className="loop-bar-track">
      <span className="loop-reserve-zone" style={{ left: `${limitPct}%`, width: `${reservePct}%` }} aria-hidden="true" />
      <div className="loop-bar" style={{ width: `${(total / scale) * 100}%` }} role="img" aria-label={`컨텍스트 ${total}자`}>
        {segments.map((seg, i) => (
          <span
            key={i}
            className={`loop-bar-seg${seg.cached ? ' cached' : ''}${seg.kind === 'stub' ? ' stub' : ''}`}
            style={{ flexGrow: seg.chars, backgroundColor: KIND_META[seg.kind].color }}
            title={`${seg.label} · ${seg.chars}자${seg.cached ? ' · 캐시 재사용' : ' · 새로 처리'}`}
          />
        ))}
      </div>
      <span className="loop-window-mark" style={{ left: `${limitPct}%` }} aria-hidden="true" />
    </div>
  )
}

function ContextItemList({
  title,
  items,
  total,
  limitChars,
  flagOver,
  sub = false,
}: {
  title: string
  items: LoopContextItem[]
  total: number
  limitChars: number
  /** 다음 호출이 남아 있을 때만 입력 한도 초과를 표시한다(답변·보고가 끝난 컨텍스트는 다시 입력되지 않는다). */
  flagOver: boolean
  sub?: boolean
}) {
  const over = flagOver && total > limitChars
  return (
    <div className={`loop-context${sub ? ' loop-context-sub' : ''}`}>
      <div className="mono loop-context-head">
        <span>{title}</span>
        <span className={over ? 'loop-over' : ''}>
          {total}자{over ? ` · 입력 한도 ${limitChars}자 초과` : ''}
        </span>
      </div>
      <ul className="loop-context-list">
        {items.map((item) => (
          <li key={item.key} className={`loop-context-item${item.kind === 'stub' ? ' stub' : ''}`}>
            <span className="loop-legend-swatch" style={{ backgroundColor: KIND_META[item.kind].color }} aria-hidden="true" />
            <span className="loop-context-label">{item.label}</span>
            {item.factIds.length > 0 ? <span className="mono loop-context-facts">사실 {item.factIds.length}</span> : null}
            <span className="mono loop-context-chars">{item.chars}자</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
