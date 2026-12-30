import { Choices, Panel } from './Controls'
import { Icon } from './Icon'
const evidence = [
  ['인증 코드', 'auth.log', '응답 3초'],
  ['DB 로그', 'db.log', '조회 18ms'],
  ['게이트웨이', 'gateway.conf', '제한 2초'],
  ['최근 변경', 'deploy.diff', '5초 → 2초'],
]
const stages = [
  [
    '요청',
    '실패한 로그인 한 건을 고릅니다. 조사자가 같은 사건을 찾을 수 있도록 요청 ID와 확인할 시각을 전달합니다.',
  ],
  [
    '분배',
    '네 조사자는 각자 필요한 원문을 읽습니다. 같은 지시를 네 번 전달하면 그만큼의 입력도 각각 처리합니다.',
  ],
  [
    '요약',
    '긴 원문에서 요청 ID와 근거 위치, 발견한 사실만 돌려줍니다. 설정과 변경 이력은 요청 시점에 적용된 버전으로 확인합니다.',
  ],
  [
    '대조',
    'r17에서 인증은 3초 걸렸지만 게이트웨이는 2초만 기다렸습니다. 이전 제한은 5초였습니다. 지연을 재현해 이 가설을 검증합니다.',
  ],
]
type Props = { step: number; setStep: (n: number) => void }
export function Flow({ step, setStep }: Props) {
  return (
    <figure className="dg-flow">
      <Choices
        label="조사 흐름"
        choices={stages.map(([name], i) => [i, i + 1 + '. ' + name] as const)}
        value={step}
        change={setStep}
      />
      <div className="dg-map" data-phase={step}>
        <div className="dg-end">
          <Icon name="delegation" />
          메인 요청<code>r17</code>
        </div>
        <svg viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true">
          {[25, 75, 125, 175].map((y) => (
            <path key={y} d={`M0 100 C48 100 52 ${y} 100 ${y}`} />
          ))}
        </svg>
        <div className="dg-tasks">
          {evidence.map(([name, file, fact]) => (
            <div key={name}>
              <span>{name}</span>
              <code>{step < 2 ? file : fact}</code>
            </div>
          ))}
        </div>
        <svg viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true">
          {[25, 75, 125, 175].map((y) => (
            <path key={y} d={`M0 ${y} C48 ${y} 52 100 100 100`} />
          ))}
        </svg>
        <div className="dg-end">
          <Icon name="compact" />
          결과 대조<code>{step === 3 ? '3초 > 2초' : 'r17'}</code>
        </div>
      </div>
      <figcaption aria-live="polite">{stages[step][1]}</figcaption>
      <div className="dg-flow-nav">
        <button disabled={step === 0} onClick={() => setStep(step - 1)}>
          <Icon name="right" />
          이전 단계
        </button>
        <span>
          {step + 1} / {stages.length}
        </span>
        <button disabled={step === stages.length - 1} onClick={() => setStep(step + 1)}>
          다음 단계
          <Icon name="right" />
        </button>
      </div>
    </figure>
  )
}
const lines: [string, number, string][] = [
  [
    'async def investigate(area):',
    0,
    '조사할 범위를 하나씩 받습니다. 예를 들어 게이트웨이 담당은 요청 r17의 제한 시간을 확인합니다.',
  ],
  [
    '    ctx = new_context(task, area)',
    1,
    '공통 요청과 담당 영역으로 별도 컨텍스트를 구성합니다. 다른 조사자의 원문은 넣지 않습니다.',
  ],
  ['    logs = await inspect(ctx)', 1, '게이트웨이 담당은 r17의 로그와 당시 적용된 설정을 확인합니다.'],
  [
    '    return extract(logs, fields)',
    2,
    'fields에 지정한 요청 ID, 근거 위치와 관찰값만 남깁니다. 출력 한 건은 r17 / gateway.conf / 제한 2초입니다.',
  ],
  [
    'reports = await gather(*(investigate(a) for a in areas))',
    1,
    '네 조사를 함께 시작합니다. 가장 늦은 보고서가 와야 전체 결과를 대조할 수 있습니다.',
  ],
  [
    'answer = correlate(reports, key="request_id")',
    3,
    '같은 r17끼리 묶어 인증 3초와 제한 2초를 비교합니다. ID가 없으면 원문을 다시 확인해야 합니다.',
  ],
]
export function Trace({ line, select }: { line: number; select: (n: number, phase: number) => void }) {
  return (
    <Panel kind="trace">
      <div className="dg-caption">
        <strong>Python 의사 코드</strong>줄을 선택해 흐름 보기
      </div>
      {lines.map(([code, phase], i) => (
        <button key={code} aria-pressed={line === i} onClick={() => select(i, phase)}>
          <span>{i + 1}</span>
          <code>{code}</code>
        </button>
      ))}
      <div aria-live="polite">
        <strong>{stages[lines[line][1]][0]}</strong> · {lines[line][2]}
      </div>
    </Panel>
  )
}
