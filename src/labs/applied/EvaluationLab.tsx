import { useMemo, useState } from 'react'
import {
  evalCases,
  evalCasesById,
  prewrittenOutputs,
  prewrittenByKey,
  caseKindLabel,
} from './fixtures'
import { summarizeEval, compareByCase, cellState } from './engine'
import type { CaseComparison } from './engine'
import type { CaseSet, PrewrittenOutput } from './types'
import { PrewrittenBadge, ComputedBadge } from './components'

/**
 * C2 · EvaluationLab
 * 개발 세트 8건 + 검증(holdout) 4건에 대해 A/B 사전 작성 출력을 나란히 채점한 결과를 보여준다.
 * 자유 편집 프롬프트의 성능은 측정하지 않는다 (명세 §4 C2).
 * 형식 사례의 JSON 파싱·필수 필드는 실제 코드(ComputedBadge)로 검사한다.
 */

type Mode = 'idle' | 'dev' | 'holdout'
type ExpandedCases = Record<string, boolean>

/** A에서 B로 바꿨을 때 사례 하나에 일어난 일. 합계가 아니라 사례 단위로 봐야 회귀가 보인다. */
type Change = 'improved' | 'regressed' | 'both-pass' | 'both-fail'
type ChangeFilter = Change | 'all'

const CHANGE_META: Record<Change, { label: string; glyph: string; hint: string }> = {
  improved: { label: '개선', glyph: '↑', hint: 'A는 실패, B는 통과' },
  regressed: { label: '회귀', glyph: '↓', hint: 'A는 통과, B는 실패' },
  'both-pass': { label: '둘 다 통과', glyph: '✓', hint: '바꿔도 그대로 통과' },
  'both-fail': { label: '둘 다 실패', glyph: '✗', hint: '바꿔도 그대로 실패' },
}
const CHANGE_ORDER: Change[] = ['improved', 'regressed', 'both-pass', 'both-fail']

function changeOf(row: CaseComparison): Change {
  const a = cellState(row.a) === 'pass'
  const b = cellState(row.b) === 'pass'
  if (row.regression || (a && !b)) return 'regressed'
  if (!a && b) return 'improved'
  return a ? 'both-pass' : 'both-fail'
}

const FORMAT_REQUIRED_FIELDS = ['decisions', 'owners', 'deadline']

/** 형식 사례의 실시간 구조 검사 결과. UI에서 "실제 계산" 뱃지로 노출. */
function checkFormat(o: PrewrittenOutput): { validJson: boolean; hasAllFields: boolean; missing: string[] } {
  const c = evalCasesById[o.caseId]
  if (!c || c.kind !== 'format') return { validJson: false, hasAllFields: false, missing: [] }
  // JSON 형식 사례(case-format-json)만 파싱 대상. 목록 형식 사례는 마크다운 규칙만 확인.
  if (c.id === 'case-format-list') {
    const startsWithBullet = /^-\s/.test(o.text.trim())
    return {
      validJson: startsWithBullet,
      hasAllFields: startsWithBullet,
      missing: startsWithBullet ? [] : ['"- " 로 시작하는 목록'],
    }
  }
  try {
    const parsed = JSON.parse(o.text) as Record<string, unknown>
    const missing = FORMAT_REQUIRED_FIELDS.filter((f) => !(f in parsed))
    return { validJson: true, hasAllFields: missing.length === 0, missing }
  } catch {
    return { validJson: false, hasAllFields: false, missing: FORMAT_REQUIRED_FIELDS.slice() }
  }
}

export function EvaluationLab() {
  const [mode, setMode] = useState<Mode>('idle')
  const [expanded, setExpanded] = useState<ExpandedCases>({})
  const [changeFilter, setChangeFilter] = useState<ChangeFilter>('all')

  const setForMode: CaseSet | null = mode === 'idle' ? null : mode

  const summaries = useMemo(() => {
    if (!setForMode) return null
    return {
      A: summarizeEval('A', setForMode, evalCases, prewrittenOutputs),
      B: summarizeEval('B', setForMode, evalCases, prewrittenOutputs),
    }
  }, [setForMode])

  // 두 세트의 통과 수를 나란히 놓기 위한 값. 검증 세트를 열었을 때 개발 세트와 순위가 같은지 비교한다.
  const bothSets = useMemo(() => {
    const of = (set: CaseSet) => ({
      A: summarizeEval('A', set, evalCases, prewrittenOutputs),
      B: summarizeEval('B', set, evalCases, prewrittenOutputs),
    })
    return { dev: of('dev'), holdout: of('holdout') }
  }, [])
  const rank = (x: { A: { contentPassed: number }; B: { contentPassed: number } }) =>
    Math.sign(x.B.contentPassed - x.A.contentPassed)
  const devRank = rank(bothSets.dev)
  const holdoutRank = rank(bothSets.holdout)
  // 한쪽이 동점이면 '반대'가 아니라 '달라짐'이다. 반대라고 말하는 건 두 세트의 승자가 서로 다를 때뿐.
  const setsReversed = devRank !== 0 && holdoutRank !== 0 && devRank !== holdoutRank
  const setsDiffer = devRank !== holdoutRank

  const casesInSet = useMemo(() => {
    if (!setForMode) return []
    return evalCases.filter((c) => c.set === setForMode)
  }, [setForMode])

  const comparison = useMemo(() => {
    if (!setForMode) return []
    return compareByCase(casesInSet, prewrittenOutputs)
  }, [casesInSet, setForMode])

  const changeCounts = useMemo(() => {
    const counts: Record<Change, number> = { improved: 0, regressed: 0, 'both-pass': 0, 'both-fail': 0 }
    for (const row of comparison) counts[changeOf(row)]++
    return counts
  }, [comparison])
  const visibleRows = useMemo(
    () => (changeFilter === 'all' ? comparison : comparison.filter((row) => changeOf(row) === changeFilter)),
    [comparison, changeFilter],
  )
  const passA = changeCounts['both-pass'] + changeCounts.regressed
  const passB = changeCounts['both-pass'] + changeCounts.improved

  // 세트를 바꾸거나 초기화하면 필터도 처음으로 돌린다.
  const runMode = (next: Mode) => {
    setMode(next)
    setChangeFilter('all')
  }
  const reset = () => {
    setMode('idle')
    setExpanded({})
    setChangeFilter('all')
  }
  const toggleExpanded = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="eval-lab">
      <div className="eval-controls" role="group" aria-label="평가 실행 제어">
        <span className="mono mute" style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          평가 세트
        </span>
        <button
          type="button"
          className={mode === 'dev' ? 'primary' : ''}
          onClick={() => runMode('dev')}
        >
          ▶ 개발 세트 실행 · 8건
        </button>
        <button
          type="button"
          className={mode === 'holdout' ? 'primary' : ''}
          onClick={() => runMode('holdout')}
        >
          ▶ 검증(holdout) 세트 확인 · 4건
        </button>
        <button type="button" onClick={reset} className="ghost">
          초기화
        </button>
        <span className="dim" style={{ fontSize: 11 }}>
          결과는 사전 작성 출력을 순수 함수로 재집계한 값이라 언제나 동일하게 재현됩니다.
        </span>
      </div>

      {mode === 'idle' ? (
        <div className="card padded" style={{ background: 'var(--bg-elev-2)' }}>
          <div className="mono mute" style={{ fontSize: 11, marginBottom: 4 }}>
            아직 실행되지 않음
          </div>
          <div className="dim" style={{ fontSize: 13, lineHeight: 1.6 }}>
            위 버튼으로 평가 세트를 실행하면 A/B 기준안의 사례별 채점을 나란히 볼 수 있습니다.
            먼저 개발 세트로 A/B를 비교하고, 마지막 확인용으로만 검증 세트를 여세요. 한 번 본 검증 세트는
            더 이상 "독립"이 아니므로 다음 개선 판단에 재사용할 수 없습니다.
          </div>
        </div>
      ) : null}

      {mode === 'holdout' ? (
        <div className="eval-holdout-warning" role="note">
          검증(holdout) 세트를 지금 열었습니다. 이후 A/B를 계속 고쳐가며 이 세트로 다시 판단하면 과적합 위험이 생깁니다.
          다음 판단이 필요하면 새 독립 세트를 준비하세요.
          <div className="eval-holdout-compare">
            내용 통과 수 · 개발 세트 A {bothSets.dev.A.contentPassed}/{bothSets.dev.A.total} · B {bothSets.dev.B.contentPassed}/{bothSets.dev.B.total}
            {' → '}검증 세트 A {bothSets.holdout.A.contentPassed}/{bothSets.holdout.A.total} · B {bothSets.holdout.B.contentPassed}/{bothSets.holdout.B.total}.{' '}
            {setsReversed
              ? `두 세트에서 A와 B의 순위가 반대입니다. 사례가 ${bothSets.holdout.A.total}건뿐이면 한 건 차이로 순위가 뒤집히므로, 이 숫자만으로 어느 쪽이 낫다고 결론짓기 어렵습니다. 합계보다 어떤 유형의 사례에서 실패했는지를 아래 표에서 확인하세요.`
              : setsDiffer
              ? `한 세트에서는 A와 B가 동점이고 다른 세트에서는 차이가 납니다. 사례가 ${bothSets.holdout.A.total}건뿐이면 한 건 차이로 순위가 달라지므로, 이 숫자만으로 결론짓기 어렵습니다. 어떤 유형의 사례에서 실패했는지를 아래 표에서 확인하세요.`
              : '두 세트에서 A와 B의 순위가 같습니다. 그래도 합계보다 어떤 유형의 사례에서 실패했는지를 아래 표에서 확인하세요.'}
          </div>
        </div>
      ) : null}

      {summaries ? (
        <>
          <div className="eval-summary-cards">
            <SummaryCard summary={summaries.A} label="A · 최소 프롬프트" tone="a" />
            <SummaryCard summary={summaries.B} label="B · 과장된 프롬프트" tone="b" />
          </div>

          <div className="eval-change" role="group" aria-label="A에서 B로 바꿨을 때 사례별 변화">
            <div className="eval-change-head">
              <span className="eval-change-title">A → B로 바꾸면 사례마다 무슨 일이 생기나</span>
              <ComputedBadge ariaLabel="사례별 변화 묶음은 실제 코드로 집계" />
            </div>
            <div className="eval-change-bar" aria-hidden="true">
              {CHANGE_ORDER.filter((c) => changeCounts[c] > 0).map((c) => (
                <span key={c} className={`eval-change-seg eval-change-${c}`} style={{ flexGrow: changeCounts[c] }} />
              ))}
            </div>
            <div className="eval-change-chips" role="radiogroup" aria-label="변화 종류로 사례 걸러 보기">
              <button
                type="button"
                role="radio"
                aria-checked={changeFilter === 'all'}
                className={`eval-change-chip${changeFilter === 'all' ? ' active' : ''}`}
                onClick={() => setChangeFilter('all')}
              >
                전체 <b>{comparison.length}</b>
              </button>
              {CHANGE_ORDER.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={changeFilter === c}
                  className={`eval-change-chip eval-change-chip-${c}${changeFilter === c ? ' active' : ''}`}
                  onClick={() => setChangeFilter(c)}
                  title={CHANGE_META[c].hint}
                >
                  <span aria-hidden="true">{CHANGE_META[c].glyph}</span> {CHANGE_META[c].label} <b>{changeCounts[c]}</b>
                </button>
              ))}
            </div>
            <div className="dim eval-change-note">
              통과 수는 A {passA}건 → B {passB}건입니다. 합계만 보면 {passB > passA ? 'B가 낫지만' : passB < passA ? 'B가 나쁘지만' : '같지만'},
              그 안에서 <b>{changeCounts.improved}건</b>이 새로 통과했고 <b>{changeCounts.regressed}건</b>은 통과하던 것이 실패로 바뀌었습니다.
              {changeCounts.regressed > 0 ? ' 회귀를 눌러 어떤 사례인지 먼저 확인하세요.' : ''}
            </div>
          </div>

          <div className="mono mute" style={{ fontSize: 11 }}>
            사례 × A/B 채점 매트릭스 · pass / fail / format-fail / regression
            {changeFilter !== 'all' ? ` · "${CHANGE_META[changeFilter].label}" ${visibleRows.length}건만 표시 중` : ''}
          </div>
          <div className="eval-matrix-wrapper">
            <table className="eval-matrix" role="table" aria-label="사례별 A/B 채점 매트릭스">
              <thead>
                <tr>
                  <th className="eval-cell-case">사례</th>
                  <th className="eval-cell-a">A</th>
                  <th className="eval-cell-b">B</th>
                  <th>비고</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="dim" style={{ fontSize: 12 }}>
                      이 세트에는 해당하는 사례가 없습니다.
                    </td>
                  </tr>
                ) : null}
                {visibleRows.map((row) => {
                  const c = evalCasesById[row.caseId]
                  const aState = cellState(row.a)
                  const bState = cellState(row.b)
                  return (
                    <tr key={row.caseId}>
                      <td className="eval-cell-case">
                        <div className="eval-cell-kind">
                          {caseKindLabel[c.kind]} · {c.set}
                        </div>
                        <div className="eval-cell-input">{c.userInput}</div>
                      </td>
                      <td className={`eval-cell-a eval-cell-${aState}`}>
                        {glyphFor(aState)}
                      </td>
                      <td className={`eval-cell-b eval-cell-${bState}${row.regression ? ' eval-cell-regression' : ''}`}>
                        {glyphFor(bState)}
                        {row.regression ? <span aria-label="회귀" title="회귀"> ↓</span> : null}
                      </td>
                      <td className="mono" style={{ fontSize: 11 }}>
                        <button
                          type="button"
                          className="ghost"
                          aria-expanded={!!expanded[row.caseId]}
                          onClick={() => toggleExpanded(row.caseId)}
                        >
                          {expanded[row.caseId] ? '접기' : '펼치기'} ▾
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {comparison.some((row) => expanded[row.caseId]) ? (
            <div className="eval-failure-list">
              <div className="eval-failure-list-title">사례 상세 · 사전 작성 출력과 정답 기준</div>
              <div className="hstack">
                <PrewrittenBadge ariaLabel="A/B 출력은 사전 작성 예시" />
                <ComputedBadge ariaLabel="형식 사례의 JSON 구조는 실제 코드로 검사" />
              </div>
              {comparison
                .filter((row) => expanded[row.caseId])
                .map((row) => {
                  const c = evalCasesById[row.caseId]
                  const aOut = row.a
                  const bOut = row.b
                  return (
                    <div key={row.caseId} className="eval-failure-item">
                      <div className="eval-failure-case">
                        [{c.set}] {caseKindLabel[c.kind]} · {c.id}
                      </div>
                      <div className="eval-failure-rubric">정답 기준: {c.rubric}</div>
                      {c.conflictNote ? (
                        <div className="eval-failure-rubric">상충 지점: {c.conflictNote}</div>
                      ) : null}
                      <div className="mono mute" style={{ fontSize: 11, marginTop: 6 }}>A 출력</div>
                      <pre className="eval-failure-output">{aOut?.text ?? '(없음)'}</pre>
                      <div className="eval-failure-note">A · {aOut?.note ?? '(없음)'}</div>
                      <FormatCheck output={aOut} caseKind={c.kind} />
                      <div className="mono mute" style={{ fontSize: 11, marginTop: 6 }}>B 출력</div>
                      <pre className="eval-failure-output">{bOut?.text ?? '(없음)'}</pre>
                      <div className="eval-failure-note">B · {bOut?.note ?? '(없음)'}</div>
                      <FormatCheck output={bOut} caseKind={c.kind} />
                      {row.regression ? (
                        <div className="eval-failure-note" style={{ color: 'var(--warn)' }}>
                          B가 A 대비 회귀했습니다. 통과율이 오르더라도 이 사례가 나빠졌다면 새 프롬프트가 안전하지 않을 수 있습니다.
                        </div>
                      ) : null}
                    </div>
                  )
                })}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

function glyphFor(state: 'pending' | 'pass' | 'fail' | 'format-fail') {
  if (state === 'pass') return '✓ pass'
  if (state === 'fail') return '✗ fail'
  if (state === 'format-fail') return '⚠ format'
  return '·'
}

function SummaryCard({
  summary,
  label,
  tone,
}: {
  summary: ReturnType<typeof summarizeEval>
  label: string
  tone: 'a' | 'b'
}) {
  return (
    <section className={`eval-summary-card eval-summary-card-${tone}`} aria-labelledby={`eval-sum-${tone}-title`}>
      <div className="hstack" style={{ justifyContent: 'space-between' }}>
        <div id={`eval-sum-${tone}-title`} className="eval-summary-card-title">
          {label}
        </div>
        <ComputedBadge ariaLabel="사례 정답 기준 통과·회귀 수는 실제 계산" />
      </div>
      <div className="eval-summary-numbers">
        <span className="eval-summary-chip pass">
          내용 정답 {summary.contentPassed} / {summary.total}
        </span>
        {summary.formatTotal > 0 && summary.formatPassed !== undefined ? (
          <span className="eval-summary-chip pass">
            형식 준수 {summary.formatPassed} / {summary.formatTotal}
          </span>
        ) : null}
        {summary.regressions > 0 ? (
          <span className="eval-summary-chip regression">↓ 회귀 {summary.regressions}</span>
        ) : null}
        {summary.failedCaseIds.length > 0 ? (
          <span className="eval-summary-chip fail">✗ 실패 {summary.failedCaseIds.length}</span>
        ) : null}
      </div>
      <div className="dim" style={{ fontSize: 12, lineHeight: 1.55 }}>
        분모는 실행된 사례 수입니다. 실행되지 않은 사례는 통계에 포함하지 않습니다. 회귀는 A 대비 B가 나빠진 사례 수이며 A에서는 항상 0입니다.
      </div>
    </section>
  )
}

function FormatCheck({ output, caseKind }: { output?: PrewrittenOutput; caseKind: string }) {
  if (!output || caseKind !== 'format') return null
  const info = checkFormat(output)
  const kOut = prewrittenByKey[`${output.caseId}:${output.draftId}`]
  if (!kOut) return null
  return (
    <div className="mono mute" style={{ fontSize: 11, marginTop: 4 }}>
      실제 계산 · {info.validJson ? '형식 구조 유효' : '형식 실패'}
      {info.missing.length > 0 ? ` · 누락: ${info.missing.join(', ')}` : ''}
    </div>
  )
}
