type Props = { focus: 'tools' | 'loop' | 'permissions' }
const descriptions = {
  tools:
    '모델은 “이 도구를 써 주세요”라고 요청하고, 실행 프로그램은 그 요청을 확인한 뒤 도구를 움직여요.',
  loop: '루프는 같은 흐름을 반복한다는 뜻이에요. 한 번 작업하고, 결과를 읽고, 다음 행동을 고르는 과정을 반복합니다.',
  permissions:
    '권한은 “누가 무엇을 해도 되는가”이고, 승인은 “이번 변경을 실제로 진행해도 되는가”예요.',
}
export function HarnessBridge({ focus }: Props) {
  return (
    <aside className="harness-bridge" aria-label="초보자를 위한 연결 설명">
      <p>
        <strong>쉽게 시작하기</strong> {descriptions[focus]}
      </p>
      <a href="#harness-basics">하네스가 처음이라면 · 공지 저장 예시부터 보기 →</a>
    </aside>
  )
}
