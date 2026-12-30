import { useState } from 'react'
import { comparisons, estimate, type Lesson } from './comparisons'

const format = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 3 })
function delta(value: number, unit: string) {
  return value === 0
    ? (unit === '점' ? '비용 ' : unit === '토큰' ? '토큰 ' : '') + '변화 없음'
    : format(Math.abs(value)) + unit + (value > 0 ? ' 증가' : ' 감소')
}
export function CostComparison({ route }: { route: Lesson }) {
  const comparison = comparisons[route]
  const [index, select] = useState(0)
  const [groups, setGroups] = useState(1)
  const option = comparison.options[index]
  const results = [0, 1].map((i) => estimate(route, i, groups))
  const [a, b] = results
  const local = a.total + b.total === 0
  const withinTime = results.flatMap((r, i) => (r.minutes <= 60 ? [comparison.options[i].name] : []))
  return (
    <section className="field-cost">
      <small>워크플로 비교 · 교육용 가상 기록</small>
      <h3>한 묶음에서 확인한 결과</h3>
      <p>{comparison.task}</p>
      <div className="j-choices" role="group" aria-label="처리 방식">
        {comparison.options.map((o, i) => (
          <button key={o.name} aria-pressed={index === i} onClick={() => select(i)}>
            {o.name}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <div className="field-total">
          입력 {format(option.input)} + 출력 {format(option.output)}{' '}
          <strong>총 {format(option.input + option.output)}토큰</strong>
        </div>
        <p>{option.result}</p>
      </div>
      <h3>같은 작업을 반복하면?</h3>
      <div className="field-actions" role="group" aria-label="업무 묶음 수">
        {[1, 10, 100].map((n) => (
          <button key={n} aria-pressed={groups === n} onClick={() => setGroups(n)}>
            {n}묶음
          </button>
        ))}
      </div>
      <p className="field-assumption">
        한 묶음과 같은 호출량과 검토 시간이 반복된다고 가정합니다. 아래는 {groups}묶음 합계입니다. 검토할 수
        있는 시간은 총 60분으로 가정합니다.
      </p>
      <div className="field-plans">
        {results.map((r, i) => (
          <article key={i} data-selected={index === i}>
            <strong>{comparison.options[i].name}</strong>
            <dl>
              <dt>모델 호출</dt>
              <dd>{format(r.calls)}회</dd>
              <dt>토큰 사용량</dt>
              <dd>{format(r.total)}개</dd>
              {!local && (
                <>
                  <dt>모델 비용</dt>
                  <dd>{format(r.milli / 1000)}점</dd>
                </>
              )}
              <dt>사람 검토</dt>
              <dd>{format(r.minutes)}분</dd>
            </dl>
            <p className="field-cap" data-over={r.minutes > 60}>
              {r.minutes > 60
                ? '검토 ' + format(r.minutes - 60) + '분 초과'
                : '검토 여유 ' + format(60 - r.minutes) + '분'}
            </p>
          </article>
        ))}
      </div>
      <div className="field-delta" aria-live="polite">
        <b>
          {comparison.options[0].name} → {comparison.options[1].name}
        </b>
        <p>
          {local
            ? '두 방식 모두 모델 호출 없음'
            : delta(b.total - a.total, '토큰') + ' · ' + delta((b.milli - a.milli) / 1000, '점')}
          <br />
          검토 시간 {delta(b.minutes - a.minutes, '분')}
        </p>
      </div>
      <small>
        {local
          ? '로컬 처리에는 모델 호출료가 없습니다.'
          : route === 'cache'
            ? '위 캐시 단가를 적용했습니다. 묶음 간에는 캐시를 공유하지 않습니다.'
            : '비용 가정 · 입력 1,000토큰당 1점, 출력 1,000토큰당 4점입니다. 캐시 할인은 없습니다.'}{' '}
        장비·도구·인건비는 제외하며 검토 시간은 가정값입니다. 품질과 오류율은 한 묶음의 관찰 결과입니다. 검토
        시간을 넘기면 처리 범위를 줄이거나 검토자를 추가하세요.
      </small>
      <h3>한 묶음의 품질과 위험</h3>
      <p>{comparison.decision}</p>
      <div className="field-review" aria-live="polite">
        <b>{groups}묶음 검토 계획</b>
        <p>
          {withinTime.length === 0
            ? '두 방식 모두 60분을 넘습니다. 처리량을 줄이거나 검토 시간을 더 확보하세요.'
            : withinTime.length === 2
              ? '두 방식 모두 검토 시간 안에 들어옵니다. 품질과 위험 조건을 충족한 방식끼리 비용을 비교하세요.'
              : '시간 안에 검토할 수 있는 방식은 ‘' +
                withinTime[0] +
                '’입니다. 품질 조건이 맞지 않으면 자동화를 보류하세요.'}
        </p>
      </div>
    </section>
  )
}
