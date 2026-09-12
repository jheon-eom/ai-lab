import type { DemoUser } from '../types'

/**
 * 가상 사용자 2명. 실제 계정이 아니라 정책·승인 흐름을 재생하기 위한 교육용 fixture.
 */
export const users: DemoUser[] = [
  {
    id: 'alice-viewer',
    displayName: 'Alice (사업개발)',
    role: 'viewer',
    groups: ['team'],
  },
  {
    id: 'bob-editor',
    displayName: 'Bob (엔지니어링 리드)',
    role: 'editor',
    groups: ['team'],
  },
]

export const usersById: Record<string, DemoUser> = Object.fromEntries(
  users.map((u) => [u.id, u]),
)
