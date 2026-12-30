export type GuideLabel = '원리 참고서' | '실무 활용' | '이론 학습'

export function GuideIcon({ label }: { label: GuideLabel }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {label === '실무 활용' ? (
        <path d="M2 6h16v11H2zM7 6V3h6v3M2 10h16M9 10v2h2v-2" />
      ) : label === '이론 학습' ? (
        <path d="M1 7l9-4 9 4-9 4zM5 9v5q5 4 10 0V9M18 8v6" />
      ) : (
        <path d="M10 5Q6 2 2 4V16Q6 14 10 17Q14 14 18 16V4Q14 2 10 5V17" />
      )}
    </svg>
  )
}
