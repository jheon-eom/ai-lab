import { createContext, useContext } from 'react'

// 현재 렌더링 중인 챕터 id를 자식(<Term> 등)이 알 수 있도록 하는 컨텍스트.
// 팝오버에서 "이 장에서는" 오버라이드 문구를 고를 때 참조된다.
export const ChapterIdContext = createContext<string | undefined>(undefined)

export function useChapterId() {
  return useContext(ChapterIdContext)
}
