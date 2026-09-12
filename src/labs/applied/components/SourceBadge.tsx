/**
 * 명세 §6·§10 · "'사전 작성 예시', '교육용 시뮬레이션', '실제 계산' 라벨을 출처에 맞게 사용한다."
 *
 * - PrewrittenBadge: fixture에서 그대로 꺼낸 출력. 모델 실제 응답이 아님.
 * - ComputedBadge: 브라우저에서 실제 코드로 계산·검증한 값(예: JSON 파싱, 필수 필드 검사).
 * - SimulationBadge: 정책/실행기의 결정적 시뮬레이터가 만든 결과(C4~ 등).
 *
 * 모든 뱃지는 색과 아이콘, 텍스트를 함께 사용해 색맹 환경에서도 구분되도록 한다.
 */

type BaseProps = {
  className?: string
  /** 접근성 보조 설명. 지정하지 않으면 라벨을 그대로 사용. */
  ariaLabel?: string
}

function Badge({
  kind,
  label,
  glyph,
  ariaLabel,
  className,
}: BaseProps & { kind: 'prewritten' | 'computed' | 'simulation'; label: string; glyph: string }) {
  return (
    <span
      className={`source-badge source-badge-${kind}${className ? ` ${className}` : ''}`}
      role="note"
      aria-label={ariaLabel ?? label}
    >
      <span className="source-badge-glyph" aria-hidden="true">
        {glyph}
      </span>
      <span className="source-badge-label">{label}</span>
    </span>
  )
}

export function PrewrittenBadge(props: BaseProps) {
  return <Badge {...props} kind="prewritten" label="사전 작성 예시" glyph="✎" />
}

export function ComputedBadge(props: BaseProps) {
  return <Badge {...props} kind="computed" label="실제 계산" glyph="∑" />
}

export function SimulationBadge(props: BaseProps) {
  return <Badge {...props} kind="simulation" label="교육용 시뮬레이션" glyph="▷" />
}
