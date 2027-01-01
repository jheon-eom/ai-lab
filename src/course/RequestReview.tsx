import { requestGuide as guide } from './lessons/part1'
import { Passage } from './Passage'

function Exchange({ prompt, reply }: { prompt: string; reply: string }) {
  return (
    <>
      <div className="rd-message" data-speaker="개발자">
        <div className="rd-speaker">개발자</div>
        <p>{prompt}</p>
      </div>
      <div className="rd-message" data-speaker="Claude">
        <div className="rd-speaker">Claude</div>
        <p>{reply}</p>
      </div>
    </>
  )
}

export function RequestCost() {
  return (
    <>
      <Passage text={guide.codeNote} />
      <table className="rd-methods">
        <caption>검색 결과가 360토큰일 때 · 교육용 가정</caption>
        <thead>
          <tr><th scope="col">처리한 토큰</th><th scope="col">검색</th><th scope="col">코드 첨부</th></tr>
        </thead>
        <tbody>
          {[
            ['원래 요청', '600 × 2', '600'],
            ['검색 지시', '40 × 2', '0'],
            ['코드와 주변 정보', '360', '80'],
            ['최종 답변', '80', '80'],
            ['합계', '1,720', '760'],
          ].map(([label, search, attach]) => (
            <tr key={label}><th scope="row">{label}</th><td>{search}</td><td>{attach}</td></tr>
          ))}
        </tbody>
      </table>
      <p>
        <strong>960토큰 차이</strong>가 생긴 이유를 세 부분으로 나눠 볼게요.<br />
        원래 요청을 한 번 더 읽어 600토큰, 검색 지시를 출력하고 다시 읽어 80토큰,
        첨부한 코드보다 긴 검색 결과를 읽어 280토큰이 더 들었습니다.
      </p>
      <p>다만 코드를 직접 찾는 데 개발자가 쓴 시간은 이 계산에 빠져 있습니다.
        파일 위치를 모른다면 검색을 맡기는 편이 더 빠를 수 있습니다.</p>
    </>
  )
}

export function RequestEvidence() {
  return <Exchange prompt={guide.prompt} reply={guide.response} />
}

export function BatchCase() {
  return (
    <>
      <table className="rd-methods">
        <caption>정산 실행 기록 · 교육용 예시</caption>
        <thead>
          <tr><th scope="col">구간</th><th scope="col">어제</th><th scope="col">오늘</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">주문 조회</th><td>1분</td><td>1분</td></tr>
          <tr><th scope="row">금액 계산</th><td>1분</td><td>1분</td></tr>
          <tr><th scope="row">결과 저장</th><td>1분</td><td><strong>6분</strong></td></tr>
          <tr><th scope="row">전체</th><td>3분</td><td>8분</td></tr>
        </tbody>
      </table>
      <Exchange prompt={guide.batchPrompt} reply={guide.batchReply} />
      <Passage text={guide.close} />
    </>
  )
}
