import { useCallback, useMemo, useState } from 'react'
import { ChapterRef } from '../../components/ChapterRef'
import {
  baselines,
  baselinesById,
  docs,
  docsById,
  evalCases,
  prewrittenByKey,
} from './fixtures'
import { buildPromptSegments, specChecklist } from './engine'
import type { PromptSegmentKey } from './engine'
import { PrewrittenBadge, ComputedBadge, EvidenceCard } from './components'
import type { PromptSpec } from './types'

/**
 * C1 · 프롬프트 명세 실습.
 *
 * 학습자가 다섯 요소를 편집하고, 기준안 A/B로 즉시 되돌리고, 제공된 문서 세트에 대한
 * 사전 작성 예시 출력을 확인한다. 자유 편집 프롬프트에 대한 모델 응답은 생성하지 않는다
 * (명세 §4 C1: "자유 편집은 명세 체크리스트로만 검토하고, 출력 비교는 명시된 기준안의 고정 예시에 한정").
 *
 * 데이터 계약: `src/labs/applied/fixtures`. 순수 계산: `src/labs/applied/engine`.
 */

/** C1 실습에서 학습자에게 처음으로 물어보는 시나리오 문서. */
const STARTING_DOC_ID = 'doc-standup-2026-09-10'
/** C1의 A/B 비교에 쓰이는 평가 사례. 스탠드업 정상 사례로 고정. */
const STARTING_CASE_ID = 'case-normal-standup'

type CopyState = { status: 'idle' | 'ok' | 'fail'; message?: string }

export function PromptSpecLab() {
  const [spec, setSpec] = useState<PromptSpec>(() => cloneSpec(baselinesById.A.spec))
  const [activeBaseline, setActiveBaseline] = useState<'A' | 'B' | 'custom'>('A')
  const [copyState, setCopyState] = useState<CopyState>({ status: 'idle' })
  // 지금 보고 있는 명세 필드. 미리보기에서 이 필드가 만든 구간을 강조한다.
  const [activeField, setActiveField] = useState<PromptSegmentKey | null>(null)

  const startingDoc = docsById[STARTING_DOC_ID]
  const startingCase = useMemo(() => evalCases.find((c) => c.id === STARTING_CASE_ID)!, [])

  const docsSummary = useMemo(() => {
    // "이 세션에서 도우미가 볼 수 있는 자료" 요약 텍스트. 문서 원문이 아니라 색인.
    const relevant = docs.filter((d) => d.status !== 'unrelated' && d.accessGroup !== 'restricted')
    return relevant
      .map((d) => `- [${d.id}] ${d.title} (${d.status}, v${d.version}, ${d.updatedAt})`)
      .join('\n')
  }, [])

  const segments = useMemo(() => buildPromptSegments(spec, docsSummary), [spec, docsSummary])
  // 복사되는 문자열은 화면에 보이는 구간을 그대로 이어 붙인 것이다.
  const preview = useMemo(() => segments.map((seg) => seg.text).join('\n\n'), [segments])
  const checklist = useMemo(() => specChecklist(spec), [spec])

  const setBaseline = useCallback((id: 'A' | 'B') => {
    setSpec(cloneSpec(baselinesById[id].spec))
    setActiveBaseline(id)
    setCopyState({ status: 'idle' })
  }, [])

  const updateField = useCallback(<K extends keyof PromptSpec>(field: K, value: PromptSpec[K]) => {
    setSpec((prev) => ({ ...prev, [field]: value }))
    setActiveBaseline('custom')
    setCopyState({ status: 'idle' })
  }, [])

  const doCopy = useCallback(async () => {
    // clipboard API가 없거나 secure context가 아닌 브라우저를 위해 textarea fallback.
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(preview)
      } else {
        const ta = document.createElement('textarea')
        ta.value = preview
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopyState({ status: 'ok', message: '복사됨' })
    } catch (err) {
      setCopyState({ status: 'fail', message: `복사 실패: ${(err as Error).message ?? '알 수 없는 오류'}` })
    }
  }, [preview])

  const outputA = prewrittenByKey[`${STARTING_CASE_ID}:A`]
  const outputB = prewrittenByKey[`${STARTING_CASE_ID}:B`]

  return (
    <div className="prompt-spec-lab">
      <section className="prompt-spec-editor" aria-labelledby="prompt-spec-editor-title">
        <div className="prompt-spec-editor-head">
          <span id="prompt-spec-editor-title" className="prompt-spec-editor-title">
            다섯 요소 편집
          </span>
          <div className="prompt-spec-baselines" role="radiogroup" aria-label="기준안">
            {baselines.map((b) => (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={activeBaseline === b.id}
                className={activeBaseline === b.id ? 'primary' : ''}
                onClick={() => setBaseline(b.id)}
              >
                {b.label}
              </button>
            ))}
            <button
              type="button"
              className="ghost"
              onClick={() => setBaseline('A')}
              aria-label="다섯 요소를 기준안 A로 초기화"
            >
              초기화
            </button>
          </div>
        </div>

        <SpecField
          field="goal"
          label="1 · 목표"
          hint="이번 요청으로 무엇을 만들 것인지 한 문장. 산출물의 대상 독자도 함께."
          value={spec.goal}
          onChange={(v) => updateField('goal', v)}
          active={activeField === 'goal'}
          onFocus={() => setActiveField('goal')}
        />
        <SpecField
          field="input"
          label="2 · 입력·근거"
          hint="모델이 어떤 자료를 볼지. 문서 id 목록이나 안내 문구. 자료 이외의 지식은 쓰지 말라는 지시도 여기에."
          value={spec.input}
          onChange={(v) => updateField('input', v)}
          active={activeField === 'input'}
          onFocus={() => setActiveField('input')}
        />
        <SpecField
          field="constraints"
          label="3 · 제약"
          hint="형식(JSON, 마크다운)·톤·금지사항. 지켜야 할 것과 하지 말아야 할 것을 짧게."
          value={spec.constraints}
          onChange={(v) => updateField('constraints', v)}
          active={activeField === 'constraints'}
          onFocus={() => setActiveField('constraints')}
        />
        <SpecField
          field="completion"
          label="4 · 완료 기준"
          hint="이 결과가 있으면 '완료'라고 볼 수 있는지. 필수 필드나 자릿수 등을 명시."
          value={spec.completion}
          onChange={(v) => updateField('completion', v)}
          active={activeField === 'completion'}
          onFocus={() => setActiveField('completion')}
        />
        <SpecField
          field="uncertainty"
          label="5 · 불확실성 처리"
          hint="자료가 부족하거나 상충할 때 어떻게 대응할지. '지어내지 말고 확인 불가로 표시' 같은 방침."
          value={spec.uncertainty}
          onChange={(v) => updateField('uncertainty', v)}
          active={activeField === 'uncertainty'}
          onFocus={() => setActiveField('uncertainty')}
        />

        <div className="hstack">
          <label className="hstack">
            <span className="mono mute" style={{ fontSize: 11 }}>few-shot 예시 개수</span>
            <select
              value={spec.fewShotCount}
              aria-label="few-shot 예시 개수"
              id="spec-fewShotCount"
              onFocus={() => setActiveField('fewShotCount')}
              onChange={(e) => {
                const n = Number(e.target.value)
                if (n === 0 || n === 1 || n === 2 || n === 3) {
                  updateField('fewShotCount', n)
                }
              }}
            >
              {[0, 1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n}개
                </option>
              ))}
            </select>
          </label>
          <span className="dim" style={{ fontSize: 11 }}>
            예시가 늘면 컨텍스트도 늘어난다. 모델 학습이 아니라 추론에 참고되는 정보다.
          </span>
        </div>

        <div className="prompt-spec-checklist" aria-live="polite">
          <div className="hstack" style={{ justifyContent: 'space-between' }}>
            <span className="mono prompt-spec-eyebrow">명세 체크리스트</span>
            <ComputedBadge ariaLabel="다섯 요소가 채워졌는지 실제 계산으로 확인" />
          </div>
          <div className="dim" style={{ fontSize: 12 }}>
            요소가 다 채워졌다고 모델이 반드시 정확하지는 않다. 채워진 상태 자체만 검사한다.
          </div>
          <ChecklistRow label="목표" ok={checklist.goal} />
          <ChecklistRow label="입력·근거" ok={checklist.input} />
          <ChecklistRow label="제약" ok={checklist.constraints} />
          <ChecklistRow label="완료 기준" ok={checklist.completion} />
          <ChecklistRow label="불확실성 처리" ok={checklist.uncertainty} />
          <div className="mono mute" style={{ fontSize: 11, marginTop: 2 }}>
            채워진 요소 {checklist.filledCount} / {checklist.totalRequired}
            {checklist.fewShotSlot ? ` · few-shot ${spec.fewShotCount}개` : ' · few-shot 없음'}
          </div>
        </div>
      </section>

      <section className="prompt-spec-preview" aria-labelledby="prompt-spec-preview-title">
        <div className="prompt-spec-preview-head">
          <span id="prompt-spec-preview-title" className="prompt-spec-preview-title">
            조립된 프롬프트 미리보기
          </span>
          <div className="hstack">
            <ComputedBadge ariaLabel="현재 다섯 요소로 브라우저에서 실제 조립된 문자열" />
            <button type="button" className="primary" onClick={doCopy}>
              복사
            </button>
          </div>
        </div>
        <pre className="prompt-spec-preview-body">
          {segments.map((seg, i) => (
            <span key={seg.key}>
              {i > 0 ? '\n\n' : null}
              <span
                className={`prompt-seg${activeField === seg.key ? ' active' : ''}`}
                data-field={seg.key}
                title="눌러서 이 구간을 만든 필드로 이동"
                onClick={() => {
                  setActiveField(seg.key)
                  document.getElementById(`spec-${seg.key}`)?.focus()
                }}
              >
                {seg.text}
              </span>
            </span>
          ))}
        </pre>
        <div className="dim prompt-seg-hint">
          왼쪽 필드를 고르면 그 내용이 들어간 구간이 강조됩니다. 구간을 누르면 그 구간을 만든 필드로 이동합니다.
          {activeField && !segments.some((seg) => seg.key === activeField)
            ? ' 지금 고른 필드는 비어 있어 프롬프트에 구간이 없습니다.'
            : ''}
        </div>
        <div className={copyState.status === 'fail' ? 'prompt-spec-copied-error' : 'prompt-spec-copied'}>
          {copyState.status === 'ok' ? '✓ 클립보드로 복사했습니다.' : null}
          {copyState.status === 'fail' ? `⚠ ${copyState.message}` : null}
          {copyState.status === 'idle' ? ' ' : null}
        </div>

        <div className="prompt-spec-output" aria-labelledby="prompt-spec-output-title">
          <div className="prompt-spec-output-head">
            <div>
              <div id="prompt-spec-output-title" className="prompt-spec-editor-title">
                이 사례에서 A와 B가 각각 만드는 예시 출력
              </div>
              <div className="dim" style={{ fontSize: 12 }}>
                사례: "{startingCase.userInput}" · 정답 기준: {startingCase.rubric}
              </div>
            </div>
            <PrewrittenBadge />
          </div>
          <div>
            <div className="mono mute" style={{ fontSize: 11 }}>A · 최소 프롬프트</div>
            <pre className="prompt-spec-output-body">{outputA.text}</pre>
            <div className="dim" style={{ fontSize: 12 }}>{outputA.note}</div>
          </div>
          <div>
            <div className="mono mute" style={{ fontSize: 11, marginTop: 8 }}>B · 과장된 프롬프트</div>
            <pre className="prompt-spec-output-body">{outputB.text}</pre>
            <div className="dim" style={{ fontSize: 12 }}>{outputB.note}</div>
          </div>
          <div className="dim" style={{ fontSize: 11, lineHeight: 1.55 }}>
            사전 작성 예시는 미리 준비한 시나리오입니다. 자유 편집한 프롬프트로 모델이 실제로 어떻게 답할지는
            평가 세트로 따로 확인해야 합니다(<ChapterRef id="prompt-evaluation" />에서 이어집니다).
          </div>
        </div>

        <div className="mono mute" style={{ fontSize: 11 }}>시작 자료</div>
        <EvidenceCard doc={startingDoc} expanded />
      </section>
    </div>
  )
}

function ChecklistRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className={`prompt-spec-checklist-row ${ok ? 'filled' : 'empty'}`}>
      <span className="prompt-spec-checklist-glyph" aria-hidden="true">
        {ok ? '✓' : '·'}
      </span>
      <span>{label}</span>
      <span className="mono" style={{ marginLeft: 'auto', fontSize: 11 }}>
        {ok ? '채워짐' : '비어 있음'}
      </span>
    </div>
  )
}

function SpecField({
  field,
  label,
  hint,
  value,
  onChange,
  active,
  onFocus,
}: {
  field: keyof PromptSpec
  label: string
  hint: string
  value: string
  onChange: (v: string) => void
  /** 미리보기에서 이 필드의 구간이 강조되고 있는가. */
  active: boolean
  onFocus: () => void
}) {
  const id = `spec-${field}`
  return (
    <div className={`prompt-spec-field${active ? ' active' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        spellCheck={false}
      />
      <div className="prompt-spec-field-hint">{hint}</div>
    </div>
  )
}

function cloneSpec(spec: PromptSpec): PromptSpec {
  return { ...spec }
}
