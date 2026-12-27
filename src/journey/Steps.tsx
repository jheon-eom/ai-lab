import { useState } from 'react'

export type StepState = { resume: number | null; remember: (index: number) => void }

export function useSteps({ resume, remember }: StepState, count: number, unit: '코드' | '토큰') {
  const [frame, setFrame] = useState(resume ?? 0)
  function seek(index: number) {
    setFrame(index)
    remember(index)
  }
  const controls = (
    <div className="j-controls" role="group" aria-label={unit + ' 이동'}>
      <button disabled={frame === 0} onClick={() => seek(frame - 1)}>
        <span aria-hidden="true">‹ </span>이전 {unit}
      </button>
      <button disabled={frame === count - 1} onClick={() => seek(frame + 1)}>
        다음 {unit}<span aria-hidden="true"> ›</span>
      </button>
      <span aria-live="polite">{frame + 1} / {count}</span>
    </div>
  )
  return { frame, seek, controls }
}
