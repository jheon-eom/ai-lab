import { Panel, Choices } from './Controls'
import { Icon } from './Icon'
import { cases, compare, durations, modes, type Mode } from './delegationModel'
const fmt = (n: number) => n.toLocaleString('ko-KR')
const metrics = [
  ['tokens', '전체 처리량', '토큰'],
  ['context', '종합 직전 메인 점유', '토큰'],
  ['seconds', '검증까지 걸린 시간', '초'],
] as const
export default function Comparison({ mode, change }: { mode: Mode; change: (m: Mode) => void }) {
  const { direct, delegated, agents } = compare(mode)
  const small = mode === 'button'
  const saved = direct.seconds - delegated.seconds
  return (
    <Panel kind="lab">
      <div className="dg-caption">
        <strong>교육용 시뮬레이션</strong>
        <button onClick={() => change('parallel')}>초기화</button>
      </div>
      <Choices
        label="비교 조건"
        choices={modes.map((m) => [m, cases[m]] as const)}
        value={mode}
        change={change}
      />
      <div aria-live="polite" aria-atomic="true">
        <div className="dg-key">
          <Icon name="delegation" />
          직접 수행과 서브 에이전트 {agents}개 위임 비교
        </div>
        {metrics.map(([key, label, unit]) => {
          const a = direct[key],
            b = delegated[key]
          return (
            <div className="dg-metric" key={key}>
              <strong>{label}</strong>
              {a === null || b === null ? (
                <span>두 방식 모두 기록 없음</span>
              ) : (
                <>
                  {[a, b].map((n, i) => (
                    <div key={i}>
                      <span>{i ? '위임' : '직접'}</span>
                      <span className="dg-track" aria-hidden="true">
                        <i style={{ width: (100 * n) / Math.max(a, b) + '%' }} />
                      </span>
                      <span>
                        {fmt(n)}
                        {unit}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>
          )
        })}
        <p className="dg-result">
          <strong>위임하면 {fmt(delegated.tokens - direct.tokens)}토큰을 더 씁니다.</strong>{' '}
          {saved > 0
            ? `완료까지 ${saved}초를 아끼지만, 조사자 네 곳의 호출도 전부 사용량에 들어갑니다.`
            : saved === 0
              ? '시간은 같습니다. 같은 네 조사를 순서대로 돌리면 메인 대화에 남는 양만 줄어듭니다.'
              : `시간도 ${-saved}초 더 걸립니다. 이 작은 변경은 한 대화에서 끝내는 편이 유리합니다.`}
        </p>
        <p>
          {small
            ? '두 방식 모두 지정한 색으로 바꾸고 같은 테스트 하나를 통과했습니다.'
            : '두 방식 모두 요청 ID, 원인 설정, 재현 입력을 보고했습니다. 메인에는 위임했을 때 56,000토큰이 덜 남았습니다.'}
        </p>
      </div>
      <details>
        <summary>계산 근거와 가정</summary>
        {small ? (
          <p>
            두 실행의 가정값을 그대로 비교합니다. 위임 쪽은 15,800 − 3,200 = 12,600토큰, 28 − 12 = 16초가 더
            듭니다. 점유량은 기록이 없어 0으로 계산하지 않습니다.
          </p>
        ) : (
          <>
            <p>1k는 1,000토큰입니다. 네 자료의 양과 보고서 길이를 고정하고 조사 순서만 바꿉니다.</p>
            <p>
              <strong>직접</strong> · 기본 8k와 원문 60k를 모아 한 번에 종합합니다. 계획과 도구 호출 12k +
              종합 입력 68k + 출력 2k = 82k입니다. 시간은 40초 × 4 + 검증을 포함한 종합 20초입니다.
            </p>
            <p>
              <strong>위임</strong> · 기본 8k + 요약 1k × 4 = 12k가 남습니다. 이 입력을 포함한 메인 호출 20k +
              조사자 26k × 4 = 124k입니다.
            </p>
            <p>
              각 조사에는 {durations.join('초, ')}초가 걸립니다. 분배 5초 +{' '}
              {mode === 'parallel' ? '가장 긴 조사 45초' : '조사 시간의 합 150초'} + 종합과 검증 25초 ={' '}
              {delegated.seconds}초입니다.
            </p>
          </>
        )}
        <p>
          각 항목의 긴 막대를 100%로 두었습니다. 캐시 내역과 단가가 없어 금액은 알 수 없습니다. 한 번씩 성공한
          사례로 반복 성공률도 추정할 수 없습니다.
        </p>
      </details>
    </Panel>
  )
}
