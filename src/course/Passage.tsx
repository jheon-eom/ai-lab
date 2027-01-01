import type { ReactNode } from 'react'

// 원고에서 줄을 바꾼 부분은 앞 문단에 이어지는 행동이나 설명이다.
export function Passage({ text, prefix }: { text: string; prefix?: ReactNode }) {
  return (
    <>
      {text.split('\n').map((paragraph, index) => (
        <p key={index} className={index ? 'rd-followup' : undefined}>
          {index === 0 && prefix}
          {paragraph}
        </p>
      ))}
    </>
  )
}
