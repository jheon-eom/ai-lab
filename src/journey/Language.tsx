import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { LanguagePractice, LanguageRecord, type LanguageProps, type LanguageState } from './LanguagePractice'
import { names, periods, evaluate, generatorFile } from './languageData'
import { fmt } from './backpropData'
import { words, pct } from './softmaxData'
import './backprop.css'
import './language.css'

type Props = LanguageProps & { stage: number; screen?: 'first' | 'cause' | LanguageState['stage'] }
function Editor({ model, stale }: { model: number; stale: boolean }) {
  const [selected, inspect] = useState<number | null>(null)
  const file = generatorFile(model, 0, stale)
  const mismatch = stale && model === 2
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        <button aria-pressed="true" onClick={() => inspect(null)}>
          {file.name}
          <span className="j-role">{file.role}</span>
        </button>
      </aside>
      <section className="j-editor">
        <SourceFile file={file} highlighted={[9, 10, 11]} selected={selected} inspect={inspect} />
        <section className="j-shell">
          <small>터미널 출력 예시 · 추천과 검증 손실</small>
          <code>$ python generate.py</code>
          <div className="j-output" role="status">
            {file.lines.at(-1)!.example}
          </div>
          <p>
            {mismatch
              ? '버전 불일치 · 화면은 바나나를 추천하지만 손실은 사과가 1위인 버전에서 왔습니다. 10행을 확인하세요.'
              : stale
                ? '지금은 두 가중치가 같습니다. 학습 후로 전환해 고정값의 문제를 확인하세요.'
                : '연결 일치 · 두 경로가 같은 가중치를 읽습니다.'}
          </p>
        </section>
      </section>
    </div>
  )
}
function Score({ model, period }: { model: number; period: number }) {
  const r = evaluate(model, period)
  return (
    <article>
      <strong>{r.name}</strong>
      <h2>
        {r.top} · {r.hits}/4
      </h2>
      <p>평균 손실 {fmt(r.mean)}비트</p>
      {r.items.map((x) => (
        <div key={x.text} className="bp-row">
          <span>
            {x.text}
            <br />
            <small>정답 확률 {pct(x.probability)}</small>
          </span>
          <b>
            {x.hit ? '일치' : '오류'} · {fmt(x.loss)}비트
          </b>
        </div>
      ))}
    </article>
  )
}
export default function Language(props: Props) {
  const { state, screen, stage, update } = props
  if (screen) return <LanguagePractice key={screen} {...props} />
  const { model = 2, stale = false } = state
  const period = stage === 3 ? (state.period ?? 1) : 0
  const r = evaluate(model, period)
  const baseline = evaluate(0, period)
  return (
    <>
      {stage === 0 && (
        <section className="j-surface bp-review">
          <small>개발자　/　다음 단어 생성</small>
          <h2>같은 입력에서 가중치만 바꿔 보세요</h2>
          <p>
            ‘오늘 나는’의 임베딩에서 얻은 특징 1.5를 고정했습니다. 사과 점수만 바꾸고 여섯 점수를 Softmax로
            확률로 바꿉니다. 고객 표시 기준을 적용하기 전의 1위를 확인하세요.
          </p>
        </section>
      )}
      <div className="j-choices" role="group" aria-label="신경망 버전">
        {[1, 2].map((i) => (
          <button key={i} aria-pressed={model === i} onClick={() => update({ model: i })}>
            {names[i]}
          </button>
        ))}
      </div>
      {stage === 0 && (
        <section className="j-surface bp-review" aria-live="polite">
          <small>
            가중치 {fmt(r.weight!)} · 사과 점수 {fmt(3 * r.weight! - 1.5)} · 바나나 점수 1.5000
          </small>
          <h2>
            오늘 나는 <strong>{r.top}</strong>
          </h2>
          {words.map((word, i) => (
            <div className="lm-bar" key={word}>
              <span>{word}</span>
              <div>
                <i style={{ width: r.p[i] * 100 + '%' }} />
              </div>
              <b>{pct(r.p[i])}</b>
            </div>
          ))}
          <p>
            1위 확률 {pct(r.confidence)} ·{' '}
            {r.confidence >= 0.7 ? '70% 기준에서도 표시' : '70% 기준에서는 숨김'}
          </p>
          <small>바나나 점수는 그대로여도 전체 합이 달라져 바나나 확률은 바뀝니다.</small>
        </section>
      )}
      {stage === 1 && (
        <>
          <div className="j-choices" role="group" aria-label="생성기 연결">
            {[false, true].map((b) => (
              <button key={String(b)} aria-pressed={stale === b} onClick={() => update({ stale: b })}>
                {b ? '생성기만 초기값 고정' : '같은 가중치 연결'}
              </button>
            ))}
          </div>
          <Editor model={model} stale={stale} />
        </>
      )}
      {stage >= 2 && (
        <section className="j-surface bp-review">
          {stage === 3 && (
            <div className="j-choices" role="group" aria-label="평가 시기">
              {periods.map((name, i) => (
                <button key={name} aria-pressed={i === period} onClick={() => update({ period: i })}>
                  {name}
                </button>
              ))}
            </div>
          )}
          <p>
            {periods[period]} ·{' '}
            {period === 0
              ? '앞에서 설정을 고를 때 본 네 건입니다.'
              : '설정을 고를 때 보지 않은 가상 메모 네 건입니다.'}{' '}
            각 문장에서 앞 두 단어만 입력하고 세 번째 단어만 채점합니다.
          </p>
          {stale && (
            <p>앞 단계의 고정값 오류를 제거하고 생성기와 평가기에 선택한 버전을 함께 연결했습니다.</p>
          )}
          <div className="bp-compare" aria-live="polite">
            <Score model={0} period={period} />
            <Score model={model} period={period} />
          </div>
          <div className="j-output" role="status">
            Trigram 대비 신경망 평균 손실 {fmt(Math.abs(r.mean - baseline.mean))}비트{' '}
            {r.mean < baseline.mean ? '감소' : '증가'} · 정답 {baseline.hits}건 → {r.hits}건
          </div>
          <p>
            Trigram은 ‘오늘 나는’ 네 건의 빈도에서 바나나 75%, 사과 25%를 얻습니다. 신경망은 그중 두 건으로
            가중치 하나를 조정하고 여섯 후보에 확률을 나눕니다. 학습 자료와 후보 수가 달라 구조만의 효과로 볼
            수 없습니다.
          </p>
        </section>
      )}
      <LanguageRecord {...props} />
    </>
  )
}
