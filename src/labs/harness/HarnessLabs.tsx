import { useState } from 'react'
import {
  advanceHarness,
  approveHarness,
  createHarness,
  emptyStore,
  interruptedJob,
  recoverJob,
  stopHarness,
  type HarnessPhase,
  type HarnessScenario,
} from './engine'
const phaseLabels: Record<HarnessPhase, string> = {
  start: '요청 받음',
  context: '자료 준비',
  proposal: '모델의 제안',
  approval: '승인 대기',
  authorized: '저장 승인됨',
  saved: '저장 응답 받음',
  verified: '결과 확인됨',
  done: '검증 후 완료',
  error: '확인 실패',
  stopped: '중단됨',
}
const nextLabels: Partial<Record<HarnessPhase, string>> = {
  start: '1. 필요한 자료 준비',
  context: '2. 모델의 제안 보기',
  proposal: '3. 저장해도 되는지 확인',
  authorized: '4. 도구로 저장하기',
  saved: '5. 실제 결과 확인',
  verified: '6. 완료 표시하기',
}
export function HarnessBasicsLab() {
  const [state, setState] = useState(() => createHarness())
  const terminal = ['done', 'error', 'stopped'].includes(state.phase)
  return (
    <div className="harness-lab card padded">
      <p className="practice-note">
        교육용 실행 시뮬레이션 · 모델의 문장은 미리 작성했습니다. 승인·저장·결과 확인·중단은
        브라우저 안의 상태를 실제로 바꿉니다. 외부 파일은 수정하지 않습니다.
      </p>
      <div className="practice-choices" role="group" aria-label="저장 상황">
        {(
          [
            ['normal', '정상 저장'],
            ['missing-artifact', '성공 응답만 오고 내용은 없음'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={state.scenario === value}
            onClick={() => setState(createHarness(value as HarnessScenario))}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="harness-status" role="status">
        <span>현재 상태</span>
        <strong>{phaseLabels[state.phase]}</strong>
        <span>{state.artifact ? '실제 저장 내용 있음' : '아직 저장 내용 없음'}</span>
      </div>
      <div className="harness-controls">
        {nextLabels[state.phase] && (
          <button type="button" className="primary" onClick={() => setState(advanceHarness)}>
            {nextLabels[state.phase]}
          </button>
        )}
        {state.phase === 'approval' && (
          <button type="button" className="primary" onClick={() => setState(approveHarness)}>
            이 예시의 공지 저장 승인
          </button>
        )}
        <button type="button" onClick={() => setState(stopHarness)} disabled={terminal}>
          작업 중단
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => setState(createHarness(state.scenario))}
        >
          처음부터 비교하기
        </button>
      </div>
      {state.phase === 'approval' && (
        <p className="harness-hint">
          승인 전에 실제 저장 내용이 비어 있는지 확인해 보세요. 승인은 지금 화면에 나온 초안에만
          적용됩니다.
        </p>
      )}
      <div className="harness-panels">
        <section aria-label="역할별 진행 기록">
          <h3>누가 무엇을 했나요?</h3>
          <ol className="harness-events">
            {state.events.map((e, i) => (
              <li key={i}>
                <span className="harness-actor">{e.actor}</span>
                <p>{e.text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="harness-artifact" aria-label="실제 저장 결과">
          <h3>실제 저장 내용</h3>
          <p>{state.artifact || '아직 아무 내용도 저장되지 않았어요.'}</p>
          <p className="practice-note">
            완료 기준: 승인된 공지 문장이 저장되어 있고, 다시 읽은 값이 일치해야 해요.
          </p>
        </section>
      </div>
    </div>
  )
}
export function HarnessRecoveryLab() {
  const [phase, setPhase] = useState<'ready' | 'interrupted' | 'recovered'>('ready')
  const [keepRecord, setKeepRecord] = useState(true)
  const [store, setStore] = useState(emptyStore)
  const [checkpoint, setCheckpoint] = useState<
    ReturnType<typeof interruptedJob>['checkpoint'] | null
  >(null)
  const [message, setMessage] = useState('먼저 저장 직후 응답이 유실되는 상황을 만들어 보세요.')
  const reset = () => {
    setPhase('ready')
    setStore(emptyStore())
    setCheckpoint(null)
    setMessage('먼저 저장 직후 응답이 유실되는 상황을 만들어 보세요.')
  }
  const interrupt = () => {
    const result = interruptedJob()
    setStore(result.store)
    setCheckpoint(result.checkpoint)
    setPhase('interrupted')
    setMessage(
      '도구에는 저장됐지만 실행기는 성공 응답을 받지 못했어요. 중단 뒤에도 저장소와 작업 기록은 남아 있습니다.',
    )
  }
  const recover = () => {
    const result = recoverJob(store, keepRecord ? checkpoint : null)
    setStore(result.store)
    setPhase('recovered')
    setCheckpoint(previous => previous ? { ...previous, done: result.done } : previous)
    setMessage(
      result.status === 'duplicate' && result.done
        ? '기록의 같은 작업 키로 확인했어요. 도구가 기존 처리 결과를 돌려줘 추가 저장 없이 완료를 확인했습니다.'
        : '결과가 한 건만 있어야 한다는 완료 기준을 통과하지 못했어요. 작업 키를 유지하지 않으면 같은 문장이 추가 저장될 수 있습니다.',
    )
  }
  return (
    <div className="harness-lab card padded">
      <p className="practice-note">
        복구 시뮬레이션 · 이 탭 안에서 실행기 메모리와 별도 저장소를 나눠 재현합니다. 실제 네트워크
        장애가 아니며, 새로고침하면 실습 데이터는 초기화됩니다.
      </p>
      <div className="harness-controls">
        <button type="button" className="primary" onClick={interrupt} disabled={phase !== 'ready'}>
          1. 저장 직후 응답 유실 재현
        </button>
        <button
          type="button"
          className="primary"
          onClick={recover}
          disabled={phase !== 'interrupted'}
        >
          2. 이어서 실행하기
        </button>
        <button type="button" onClick={reset}>
          비교 실험 초기화
        </button>
      </div>
      <label className="practice-check">
        <input
          type="checkbox"
          checked={keepRecord}
          disabled={phase === 'recovered'}
          onChange={(e) => setKeepRecord(e.target.checked)}
        />
        작업 기록의 같은 요청 키를 사용해 재개
      </label>
      <div className="harness-status" role="status">
        <span>
          {phase === 'ready'
            ? '실행 전'
            : phase === 'interrupted'
              ? '응답 유실 · 결과 확인 필요'
              : '재개 후'}
        </span>
        <strong>실제 저장 {store.entries.length}회</strong>
      </div>
      <div className="practice-feedback" aria-live="polite">
        <p>{message}</p>
      </div>
      <div className="harness-panels">
        <section className="harness-artifact">
          <h3>도구 쪽에 남은 결과</h3>
          {store.entries.length ? (
            <ol>
              {store.entries.map((text, i) => (
                <li key={i}>{text}</li>
              ))}
            </ol>
          ) : (
            <p>아직 저장하지 않았어요.</p>
          )}
        </section>
        <section className="harness-artifact">
          <h3>다음 실행기에 넘길 작업 기록</h3>
          {checkpoint ? (
            <dl className="harness-record">
              <dt>목표</dt>
              <dd>승인된 공지를 한 번 저장</dd>
              <dt>작업 키</dt>
              <dd>
                <code>{checkpoint.operationId}</code>
              </dd>
              <dt>확인할 것</dt>
              <dd>이 작업 키의 처리 결과가 이미 있는가?</dd>
              <dt>완료 검증</dt><dd>{checkpoint.done ? '한 번 저장된 결과 확인됨' : '완료로 처리할 수 없음'}</dd>
              <dt>다음 행동</dt>
              <dd>기존 결과 확인 → 필요할 때 같은 키로 재시도 → 결과 검증</dd>
            </dl>
          ) : (
            <p>작업 전에는 목표·키·다음 확인 지점을 준비해요.</p>
          )}
        </section>
      </div>
      <p className="practice-note">
        같은 키의 중복을 막는 처리는 도구 쪽에도 있어야 합니다. 기록 파일만 저장한다고 중복이
        자동으로 방지되지는 않아요. 실행을 멈추는 것과 이미 저장된 결과를 되돌리는 것도 다릅니다.
      </p>
    </div>
  )
}
