import { useRef, useState } from 'react'

export function ProgressReset({ onReset }: { onReset: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const close = () => {
    setConfirming(false)
    requestAnimationFrame(() => opener.current?.focus())
  }
  return (
    <details className="progress-settings" onToggle={event => { if (!event.currentTarget.open) setConfirming(false) }}>
      <summary>학습 기록 관리</summary>
      <p>진도는 이 기기에, 풀던 답은 이 탭에 저장돼요. 초기화하면 읽은 장·확인 문제 통과 기록·풀던 답이 지워져요.</p>
      <button ref={opener} type="button" className="ghost progress-reset" aria-expanded={confirming} onClick={() => { setDone(false); setConfirming(true) }}>학습 기록 초기화</button>
      {confirming && <div className="reset-confirm" role="group" aria-label="학습 기록 초기화 확인">
        <p><strong>학습 기록을 모두 지울까요?</strong><br />초기화한 기록은 복구할 수 없어요.</p>
        <button type="button" onClick={close}>기록 유지</button>
        <button type="button" onClick={() => { onReset(); setDone(true); close() }}>모든 학습 기록 지우기</button>
      </div>}
      <span role="status">{done ? '학습 기록을 초기화했어요.' : ''}</span>
    </details>
  )
}
