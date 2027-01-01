import './dialogue.css'

export function Exchange({ prompt, reply }: { prompt: string; reply: string }) {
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
