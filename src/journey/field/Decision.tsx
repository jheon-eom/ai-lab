import { useState } from 'react'
import type { Case } from './cases'

export function Decision({ example }: { example: Case }) {
  const [choice, choose] = useState<number>()
  const [record, action, alternative, reason, risk] = example
  const items = [action, alternative]
  // Keep keyboard order stable as the drawer is reopened.
  const order = (record.length + action.length) % 2 ? [0, 1] : [1, 0]
  return (
    <section className="field-decision">
      <small>현장 판단 연습 · 가상 사례</small>
      <p className="field-record">{record}</p>
      <h3>무엇을 먼저 하시겠어요?</h3>
      <div role="group" aria-label="업무 대응" className="field-actions">
        {order.map((i) => (
          <button key={items[i]} aria-pressed={choice === i} onClick={() => choose(i)}>
            {items[i]}
          </button>
        ))}
      </div>
      {choice !== undefined && (
        <div className="field-feedback" role="status" data-risk={choice === 1}>
          <strong>{choice === 0 ? '선택 근거' : '다시 검토할 위험'}</strong>
          <p>{choice === 0 ? reason : risk}</p>
          {choice === 1 && <p>다음 조치 · {action}</p>}
        </div>
      )}
    </section>
  )
}
