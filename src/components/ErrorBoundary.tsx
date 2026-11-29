import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type Props = {
  children: ReactNode
}

type State = {
  error: Error | null
}

// Parent should pass `key={someId}` to remount and clear error on context change.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info.componentStack)
    }
  }

  reset = () => this.setState({ error: null })

  render() {
    const err = this.state.error
    if (!err) return this.props.children

    return (
      <div className="card padded" role="alert" aria-live="assertive">
        <div className="chip" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 10 }}>
          error
        </div>
        <h2 style={{ marginTop: 0 }}>이 챕터를 렌더링하지 못했어요</h2>
        <p className="dim" style={{ maxWidth: 640 }}>
          컴포넌트에서 예외가 발생했습니다. 다른 챕터로 이동하거나 아래 버튼으로 재시도할 수 있어요.
        </p>
        <pre style={{ marginTop: 12 }}>{err.message}</pre>
        <div className="hstack" style={{ marginTop: 14 }}>
          <button type="button" className="primary" onClick={this.reset}>
            다시 시도
          </button>
          <button type="button" onClick={() => (window.location.hash = 'intro')}>
            인트로로 돌아가기
          </button>
        </div>
      </div>
    )
  }
}
