import { useState } from 'react'
import {
  completionTime,
  documentTotal,
  estimateBudget,
  normalizeKorean,
  percentile,
  rankingMetrics,
  reciprocalRankFusion,
} from './engine'
import {
  evidenceCases,
  evidenceOptions,
  keywordRanking,
  searchDocs,
  semanticRanking,
  strategyCases,
  strategyOptions,
} from './scenarios'

function LabNote({ children }: { children: React.ReactNode }) {
  return <p className="practice-note">{children}</p>
}
function Result({ label, value }: { label: string; value: string }) {
  return (
    <div className="practice-result">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export function EvidenceLab() {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const item = evidenceCases[index],
    choice = answers[item.id]
  const correct = evidenceCases.filter((c) => answers[c.id] === c.answer).length
  return (
    <div className="practice-lab card padded">
      <LabNote>직접 판단하는 실습 · 모든 문서와 주장은 교육용 가상 사례입니다.</LabNote>
      <div className="practice-choices" role="group" aria-label="검증할 사례">
        {evidenceCases.map((c, i) => (
          <button key={c.id} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
            {i + 1}. {c.title}
          </button>
        ))}
      </div>
      <div className="practice-evidence">
        <h3>확인 가능한 원문</h3>
        <p>{item.source}</p>
      </div>
      <div className="practice-claim">
        <h3>검토할 답변</h3>
        <p>{item.claim}</p>
      </div>
      <div className="practice-choices" role="group" aria-label="근거 판단">
        {evidenceOptions.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={choice === id}
            onClick={() => setAnswers({ ...answers, [item.id]: id })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="practice-feedback" aria-live="polite">
        {choice ? (
          <>
            <strong>
              {choice === item.answer ? '판단이 맞아요.' : '근거를 다시 대조해 보세요.'}
            </strong>
            <p>{item.why}</p>
          </>
        ) : (
          <p>원문이 실제로 뒷받침하는 범위를 골라보세요.</p>
        )}
      </div>
      <p className="practice-note">
        올바르게 판단한 사례 {correct} / {evidenceCases.length} · 장의 학습 기록은 아래 확인 문제를
        통과하면 저장돼요.
      </p>
    </div>
  )
}

export function KoreanSearchLab() {
  const [method, setMethod] = useState('keyword'),
    [k, setK] = useState(3),
    [currentOnly, setCurrentOnly] = useState(false)
  const [normalized, setNormalized] = useState(false)
  const permitted = new Set(
    searchDocs.filter((d) => d.allowed && (!currentOnly || d.current)).map((d) => d.id as string),
  )
  const keywords = keywordRanking.filter((id) => permitted.has(id)),
    semantics = semanticRanking.filter((id) => permitted.has(id))
  const ranking =
    method === 'keyword'
      ? keywords
      : method === 'semantic'
        ? semantics
        : reciprocalRankFusion([keywords, semantics])
  const metrics = rankingMetrics(
    ranking,
    searchDocs.filter((d) => d.relevant).map((d) => d.id),
    k,
  )
  const composed = '한글',
    decomposed = composed.normalize('NFD')
  const same = normalized
    ? normalizeKorean(composed) === normalizeKorean(decomposed)
    : composed === decomposed
  return (
    <div className="practice-lab card padded">
      <LabNote>
        가상 검색 순위에 기반한 계산 · 실제 임베딩 검색은 호출하지 않습니다. 정밀도·재현율과 RRF는
        아래 데이터로 계산합니다.
      </LabNote>
      <p className="practice-question">질문: “재택근무 식비는 어떤 기준으로 신청하나요?”</p>
      <div className="practice-choices" role="group" aria-label="검색 방식">
        {[
          ['keyword', '키워드 순위'],
          ['semantic', '의미 검색 예시 순위'],
          ['hybrid', 'RRF로 순위 합치기'],
        ].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={method === id} onClick={() => setMethod(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="practice-controls">
        <label>
          상위 문서 수 k{' '}
          <select value={k} onChange={(e) => setK(Number(e.target.value))}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}개
              </option>
            ))}
          </select>
        </label>
        <label className="practice-check">
          <input
            type="checkbox"
            checked={currentOnly}
            onChange={(e) => setCurrentOnly(e.target.checked)}
          />
          현행 문서만 후보에 넣기
        </label>
      </div>
      <div className="practice-results" aria-live="polite">
        <Result label={`정밀도 P@${k}`} value={`${(metrics.precision * 100).toFixed(0)}%`} />
        <Result label={`재현율 R@${k}`} value={`${(metrics.recall * 100).toFixed(0)}%`} />
        <Result label={`첫 관련 문서 RR@${k}`} value={metrics.reciprocalRank.toFixed(2)} />
      </div>
      <ol className="practice-docs">
        {metrics.top.map((id) => {
          const d = searchDocs.find((d) => d.id === id)!
          return (
            <li key={id}>
              <div>
                <strong>{d.title}</strong>
                <span className={`practice-status ${d.relevant ? 'is-relevant' : ''}`}>
                  {d.relevant ? '질문에 관련 있음' : !d.current ? '폐기된 문서' : '질문과 무관'}
                </span>
              </div>
              <p>{d.text}</p>
            </li>
          )
        })}
      </ol>
      <p className="practice-note">
        관련 문서의 정답 집합은 a·c·d, 총 3개입니다. 권한 없는 f는 모든 방식에서 검색 전에
        제외합니다. 반환 문서가 k개보다 적어도 P@k의 분모는 k입니다. RR은 이 질문 하나의 값이며 여러
        질문의 평균이 MRR입니다.
      </p>
      <details className="practice-details">
        <summary>한국어 문자열이 같아 보여도 다른 이유</summary>
        <p>
          “한글”을 완성형과 분해된 자모로 저장한 예시입니다. Unicode NFC로 정규화하면 동등한 표현을
          맞출 수 있습니다. 띄어쓰기·오타·동의어까지 해결하는 기능은 아닙니다.
        </p>
        <label className="practice-check">
          <input
            type="checkbox"
            checked={normalized}
            onChange={(e) => setNormalized(e.target.checked)}
          />
          NFC 정규화 적용
        </label>
        <p aria-live="polite">
          문자열 비교: <strong>{same ? '같음' : '다름'}</strong> · 정규화 전 코드 포인트 수:{' '}
          {[...composed].length} / {[...decomposed].length}. 이 수는 LLM 토큰 수가 아닙니다.
        </p>
      </details>
    </div>
  )
}

export function StrategyLab() {
  const [index, setIndex] = useState(0),
    [answers, setAnswers] = useState<Record<number, string>>({})
  const item = strategyCases[index],
    answer = answers[index]
  return (
    <div className="practice-lab card padded">
      <LabNote>
        설계 판단 연습 · 정해진 조건에서 우선 검토할 방법을 고릅니다. 유일한 아키텍처 정답을
        제시하는 도구는 아닙니다.
      </LabNote>
      <div className="practice-choices" role="group" aria-label="설계 상황">
        {strategyCases.map((c, i) => (
          <button
            type="button"
            key={c.title}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            상황 {i + 1}
          </button>
        ))}
      </div>
      <h3>{item.title}</h3>
      <p>{item.detail}</p>
      <div className="practice-choices" role="group" aria-label="우선 검토할 방법">
        {strategyOptions.map((option) => (
          <button
            type="button"
            key={option}
            aria-pressed={answer === option}
            onClick={() => setAnswers({ ...answers, [index]: option })}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="practice-feedback" aria-live="polite">
        {answer ? (
          <>
            <strong>
              {answer === item.best
                ? '좋은 출발점이에요.'
                : `이 조건에서는 ${item.best}부터 검토해 보세요.`}
            </strong>
            <p>{item.reason}</p>
            <p>공통으로 필요한 것: 대표 사례 평가 → 기준안과 비교 → 실패 유형 기록.</p>
          </>
        ) : (
          <p>어떤 정보가 부족한지, 어떤 행동이 반복해서 틀리는지부터 판단해 보세요.</p>
        )}
      </div>
    </div>
  )
}

export function DocumentLab() {
  const [showHeader, setShowHeader] = useState(true),
    [unit, setUnit] = useState<'원' | '천원'>('원'),
    [merged, setMerged] = useState(false)
  const amount = documentTotal(unit, merged ? [120, 350, 40] : [120, 35, 40]),
    expected = documentTotal('천원', [120, 35, 40])
  return (
    <div className="practice-lab card padded">
      <LabNote>
        문서 검증 시뮬레이션 · 아래 표는 화면에 그린 가상 원본입니다. 실제 이미지 인식이나 OCR을
        실행하지 않습니다.
      </LabNote>
      <label className="practice-check">
        <input
          type="checkbox"
          checked={showHeader}
          onChange={(e) => setShowHeader(e.target.checked)}
        />
        원본의 제목과 단위까지 함께 보기
      </label>
      <div className="practice-paper">
        {showHeader && (
          <>
            <h3>가상 프로젝트 지출 요약</h3>
            <p>기간: 2026년 10월 · 금액 단위: 천원</p>
          </>
        )}
        <table>
          <caption className="sr-only">가상 지출의 항목과 금액</caption>
          <thead>
            <tr>
              <th scope="col">항목</th>
              <th scope="col">금액</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>재료</td>
              <td>120</td>
            </tr>
            <tr>
              <td>배송</td>
              <td>35</td>
            </tr>
            <tr>
              <td>포장</td>
              <td>40</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="practice-controls">
        <label>
          추출 결과에서 적용한 단위
          <select value={unit} onChange={(e) => setUnit(e.target.value as '원' | '천원')}>
            <option>원</option>
            <option>천원</option>
          </select>
        </label>
        <label className="practice-check">
          <input type="checkbox" checked={merged} onChange={(e) => setMerged(e.target.checked)} />
          OCR 오류 예시: 배송 35를 350으로 읽기
        </label>
      </div>
      <div className="practice-results" aria-live="polite">
        <Result label="추출 값으로 계산한 합계" value={`${amount.toLocaleString('ko-KR')}원`} />
        <Result
          label="원본 기준 정답"
          value={showHeader ? `${expected.toLocaleString('ko-KR')}원` : '단위 확인 필요'}
        />
      </div>
      <div className="practice-feedback" aria-live="polite">
        {!showHeader ? (
          <p>
            잘린 표만으로는 “원”과 “천원”을 구분할 수 없어요. 제목·단위가 있는 영역을 다시
            확인하세요.
          </p>
        ) : amount === expected ? (
          <p>
            단위와 숫자가 모두 원본과 일치해요. 이제 합계뿐 아니라 누락된 행이 없는지도 확인하세요.
          </p>
        ) : (
          <p>
            {unit === '원' ? '숫자가 정확해도 단위를 빼먹으면 합계가 1,000배 달라집니다. ' : ''}
            {merged ? '배송 숫자를 원본과 다시 대조하세요. ' : ''}더 큰 모델을 고르기 전에 원문
            확인과 숫자 검증이 필요합니다.
          </p>
        )}
      </div>
    </div>
  )
}

export function OperationsLab() {
  const [requests, setRequests] = useState(10000),
    [inputTokens, setInputTokens] = useState(2000),
    [outputTokens, setOutputTokens] = useState(400),
    [cached, setCached] = useState(0),
    [retry, setRetry] = useState(0)
  const [inputRate, setInputRate] = useState(2000),
    [outputRate, setOutputRate] = useState(8000),
    [cachedRate, setCachedRate] = useState(500)
  const [firstMs, setFirstMs] = useState(600),
    [tps, setTps] = useState(50)
  const budget = estimateBudget({
    requests,
    inputTokens,
    outputTokens,
    inputRate,
    outputRate,
    cachedRate,
    cachedFraction: cached / 100,
    retryFraction: retry / 100,
  })
  const samples = [...Array.from({ length: 18 }, () => 1), 8, 12]
  const fields: [string, number, (v: number) => void, number, number][] = [
    ['월 요청 수', requests, setRequests, 0, 10000000],
    ['요청당 입력 토큰', inputTokens, setInputTokens, 0, 1000000],
    ['요청당 출력 토큰', outputTokens, setOutputTokens, 1, 100000],
    ['캐시 입력 토큰 비중 (%)', cached, setCached, 0, 100],
    ['한 번 재시도하는 요청 비중 (%)', retry, setRetry, 0, 100],
  ]
  return (
    <div className="practice-lab card padded">
      <LabNote>
        가정 기반 계산기 · 단가는 실제 서비스 가격이 아닌 수정 가능한 교육용 값입니다. 외부 API를
        호출하거나 비용을 청구하지 않습니다.
      </LabNote>
      <div className="practice-results practice-budget-summary" aria-live="polite">
        <Result
          label="월 토큰 비용 추정"
          value={`${Math.round(budget.monthly).toLocaleString('ko-KR')}원`}
        />
        <Result label="재시도 포함 월 호출 수" value={budget.attempts.toLocaleString('ko-KR')} />
      </div>
      <div className="practice-fields">
        {fields.map(([label, value, set, min, max]) => (
          <label key={label}>
            {label}
            <input
              type="number"
              min={min}
              max={max}
              step={1}
              value={value}
              onChange={(e) => set(Math.min(max, Math.max(min, Number(e.target.value) || 0)))}
            />
          </label>
        ))}
      </div>
      <details className="practice-details">
        <summary>단가 가정 바꾸기 · 100만 토큰당 원</summary>
        <div className="practice-fields">
          {(
            [
              ['일반 입력 단가', inputRate, setInputRate],
              ['캐시 읽기 단가', cachedRate, setCachedRate],
              ['출력 단가', outputRate, setOutputRate],
            ] as const
          ).map(([label, value, set]) => (
            <label key={label}>
              {label}
              <input
                type="number"
                min={0}
                max={10000000}
                value={value}
                onChange={(e) => set(Math.min(10000000, Math.max(0, Number(e.target.value) || 0)))}
              />
            </label>
          ))}
        </div>
      </details>
      <p className="practice-note">
        각 요청은 최대 한 번만 재시도하며 재시도도 같은 토큰을 쓴다고 가정합니다.
        도구·검색·서버·캐시 쓰기·세금 등은 제외합니다. 추론 토큰 등 별도 과금 항목과 실제 캐시
        조건은 선택한 서비스의 사용량·가격표로 확인하세요.
      </p>
      <details className="practice-details">
        <summary>개발자 심화 · 첫 토큰과 완료 시간은 달라요</summary>
        <div className="practice-fields">
          <label>
            첫 토큰 대기 시간 (ms)
            <input
              type="number"
              min={0}
              max={60000}
              value={firstMs}
              onChange={(e) =>
                setFirstMs(Math.min(60000, Math.max(0, Number(e.target.value) || 0)))
              }
            />
          </label>
          <label>
            이후 초당 출력 토큰
            <input
              type="number"
              min={1}
              max={1000}
              value={tps}
              onChange={(e) => setTps(Math.min(1000, Math.max(1, Number(e.target.value) || 1)))}
            />
          </label>
        </div>
        <p aria-live="polite">
          스트리밍 시작: {(firstMs / 1000).toFixed(2)}초 · 출력 완료 추정:{' '}
          {completionTime(firstMs, outputTokens, tps).toFixed(2)}초. 일정한 출력 속도의 단순
          모형이며 네트워크 끊김·도구 실행 시간은 제외합니다.
        </p>
        <p>
          가상 요청 20건이 1초 × 18건, 8초, 12초라면 평균은{' '}
          {(samples.reduce((a, b) => a + b, 0) / samples.length).toFixed(1)}초지만 P95는{' '}
          {percentile(samples, 0.95)}초입니다. P95는 정렬 후 ceil(0.95 × 건수)번째 값으로
          계산했습니다.
        </p>
      </details>
    </div>
  )
}
