import { url } from './routes'

export function DayOne() {
  return (
    <div className="j-ide j-day">
      <aside>
        <small>파일 탐색기</small>
        <div>▾　my-ai</div>
        <small>　 파일 0개</small>
      </aside>
      <section className="j-editor">
        <div className="j-row">
          <code>my-ai　/　시작하기</code>
          <small>TASK 01</small>
        </div>
        <div className="j-brief">
          <svg width="96" height="76" viewBox="0 0 96 76" fill="none" aria-hidden="true">
            <path d="M6 56V13Q6 8 12 8H34L44 18H78Q84 18 84 24V61H6Z" fill="#29494c" stroke="#75e3c6" />
            <g className="j-sheet">
              <rect x="20" y="8" width="51" height="54" rx="4" fill="#c4fff1" transform="rotate(-6 20 8)" />
              <path d="M30 18L57 15M31 24L65 20M32 30L50 28" stroke="#41776e" strokeWidth="2.5" />
            </g>
            <path
              d="M6 61L16 35Q17 31 22 31H88Q93 31 91 37L81 63Q80 66 76 66H10Q4 66 6 61Z"
              fill="#245c55"
              stroke="#9dffe1"
              strokeWidth="1.5"
            />
            <path d="M32 42L38 48L29 54M42 54H55" stroke="#bcffeb" strokeWidth="2" />
          </svg>
          <small>첫 번째 개발 과제</small>
          <h2>
            메모장에 다음 단어를 추천하는
            <br />
            기능을 구현해야 합니다.
          </h2>
          <p>
            문장 네 줄을 학습 데이터로 사용합니다. 각 단어 뒤에 어떤 단어가 몇 번 나오는지 세어 추천할
            단어를 정합니다.
          </p>
          <a href={url(4)} className="j-action">
            <span aria-hidden="true">＋</span> corpus.txt 불러오기
          </a>
          <p className="j-source">준비된 학습 데이터 · 4줄</p>
        </div>
        <section className="j-shell">
          <small>터미널　 /　 실행 예시</small>
          <code>
            <strong>~ $</strong> mkdir my-ai &amp;&amp; cd my-ai
          </code>
          <code>
            <strong>~/my-ai $</strong> <i aria-hidden="true" />
          </code>
        </section>
      </section>
      <section className="j-preview">
        <small>고객 화면　 /　 개발 전</small>
        <div className="j-paper">
          <small>내 메모</small>
          <div>
            나는 <i aria-hidden="true" />
          </div>
          <small>아직 추천 기능이 없습니다.</small>
        </div>
        <h2>기대 동작</h2>
        <p>
          사용자가 ‘나는’을 입력하면 다음 단어 후보가 나타납니다. 하나를 선택하면 메모에 추가되고 그 뒤에 올
          말을 다시 예측합니다.
        </p>
        <h2>구현 단계</h2>
        <ol>
          <li>문장 네 줄 살펴보기</li>
          <li>단어별 확률 계산하기</li>
          <li>메모장에서 추천 확인하기</li>
        </ol>
      </section>
    </div>
  )
}
