import type { History } from './log'
import { question } from '../Prologue'
import { commuteRun } from '../prologueData'
import { chosenRun } from '../workshopState'
import { replay } from '../traces'
import { workshops } from '../workshops'

export function Closing({ history }: { history: History }) {
  const {
    mission,
    records: { deploy },
  } = history
  const slot = chosenRun(deploy)
  if (slot === undefined) return null
  const lab = workshops.find((l) => l.id === 'deploy')!
  const candidate = lab.runs[slot]
  const trace = deploy.diagnosis === undefined ? undefined : replay('deploy', deploy, slot % 2)
  const checks = trace?.plot?.type === 'checks' ? trace.plot.values : undefined
  const held = deploy.decision === 3
  // The customer preview requires the original benchmark AND the selected validation path.
  const ready = (i: number) => !held && candidate[0] === lab.target && candidate[2] <= 30 && checks?.[i][2]
  return (
    <section className="story-close">
      <h2>다시, 출근길에 받은 질문</h2>
      <blockquote>{question}</blockquote>
      {mission.first ? (
        <p>처음 답변 · {commuteRun(mission.first).text}</p>
      ) : (
        <p>프롤로그 기록이 없어 처음 질문만 불러왔습니다.</p>
      )}
      <p>
        고객 화면 미리보기 · 가상 자료로 검증한 예시입니다. 기준 실험을 통과한 후보에서 추가 검사까지 통과한
        경로만 안내합니다.
      </p>
      <div className="story-outcome">
        <b>출근길</b>
        <p>
          {ready(0)
            ? '서울 오늘 08시 예보센터 자료에 따르면 강수 확률은 70%입니다. 우산을 챙기는 편이 좋겠습니다.'
            : held
              ? '자동 답변을 보류했습니다. 담당자 확인을 기다립니다.'
              : '자동 안내 보류 · 기준 실험과 최신 예보 확인 결과를 검토하세요.'}
        </p>
      </div>
      <div className="story-outcome">
        <b>정산팀</b>
        <p>
          {ready(1)
            ? '주문 원장 합계 120만 원에서 환불 20만 원을 뺀 순매출은 100만 원입니다.'
            : held
              ? '정산 자동화를 보류했습니다. 전표를 담당자에게 넘깁니다.'
              : '자동 집계 안내 보류 · 전표 대조와 검산 예산을 확인하세요.'}
        </p>
      </div>
      <p>
        장애 접수 ·{' '}
        {deploy.transfer === 0
          ? '무인 배포를 선택했지만 긴급 누락이 남아 있습니다. 확대 전에 보완이 필요합니다.'
          : '긴급 분류는 사람이 확인합니다. 자동화 범위는 초안 작성까지입니다.'}
      </p>
    </section>
  )
}
