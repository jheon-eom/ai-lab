import { CompletionMemo } from './CompletionMemo'
import { useState } from 'react'
import { SourceFile } from './SourceFile'
import { useSteps, type StepState } from './Steps'
import { backupFile, historyFile, trigramFile } from './trigramFiles'
import './trigram.css'

type Day = '어제' | '오늘'
const frames = [
  {
    lines: [1, 2, 3, 4],
    title: '문장을 토큰으로 나눕니다',
    output: '어제 / 나는 / 사과를 / 먹었다',
    note: '‘어제’와 ‘오늘’을 구분하려면 먼저 각 문장에서 시간 표현을 별도 토큰으로 분리해야 합니다.',
  },
  {
    lines: [5, 6],
    title: '세 토큰씩 한 칸 이동합니다',
    output: '어제 나는 사과를 → 나는 사과를 먹었다',
    note: '첫 묶음에서 ‘어제 나는’은 고객이 입력한 부분이고 ‘사과를’은 추천할 후보입니다.',
  },
  {
    lines: [7],
    title: '시간별로 따로 셉니다',
    output: '어제 나는  →  사과를 4회\n오늘 나는  →  사과를 1회 · 바나나를 3회',
    note: '이제 같은 ‘나는’으로 끝나도 앞의 토큰에 따라 다른 표에 기록됩니다.',
  },
  {
    lines: [8, 9, 10, 11],
    title: '각 묶음의 합계로 나눕니다',
    output: '어제 나는  →  사과를 100%\n오늘 나는  →  사과를 25% · 바나나를 75%',
    note: '‘오늘 나는’ 뒤에는 ‘바나나를’이 4번 중 3번 나옵니다. 그래서 메모장은 ‘어제’와 다른 단어를 먼저 추천합니다.',
  },
]

function Mission() {
  const [two, setTwo] = useState(false)
  return (
    <div className="j-duo">
      <section className="j-surface">
        <small>TASK 02　 /　 메모장 자동 완성</small>
        <h2>시간 표현에 따라 추천 단어가 달라지도록 구현해야 합니다.</h2>
        <p>
          기존 모델은 ‘어제 나는’과 ‘오늘 나는’을 같은 입력으로 처리합니다. 마지막 단어가 둘 다 ‘나는’이기 때문입니다.
        </p>
        <p>
          이번에는 앞의 두 토큰을 한 묶음으로 만들어, 그 뒤에 올 토큰을 예측합니다. 이렇게 세 토큰의 관계를 배우는
          모델이 <strong>Trigram</strong>입니다.
        </p>
        <div className="j-output">
          새 학습 자료 · 시간 표현이 있는 8문장
          <br />
          변경할 부분 · 후보를 셀 때 쓰는 기준
        </div>
      </section>
      <section className="j-surface">
        <small>설계 실험　 /　 참고할 범위 선택</small>
        <h2>어디까지 읽어야 구분될까요?</h2>
        <div className="j-choices">
          <button aria-pressed={!two} onClick={() => setTwo(false)}>
            Bigram · 한 토큰
          </button>
          <button aria-pressed={two} onClick={() => setTwo(true)}>
            Trigram · 두 토큰
          </button>
        </div>
        <div className="tri-window" aria-live="polite">
          {['어제', '오늘'].map((day) => (
            <div key={day} className="j-token-row">
              <span className={two ? '' : 'j-ignored'}>{day}</span>
              <span>나는</span> → <b>{two ? day + ' 표' : '공통 표'}</b>
            </div>
          ))}
          <p>
            {two
              ? '두 문맥을 따로 집계할 수 있습니다. 각 표에 어떤 단어가 쌓일지 확인해 보세요.'
              : '시간 표현은 집계에 쓰이지 않습니다. 위에서 두 토큰을 선택해 보세요.'}
          </p>
        </div>
      </section>
    </div>
  )
}

function WindowTrace({ frame }: { frame: number }) {
  const tokens = ['어제', '나는', '사과를', '먹었다']
  if (frame === 0)
    return (
      <div className="j-token-row">
        {tokens.map((token) => (
          <span key={token}>{token}</span>
        ))}
      </div>
    )
  if (frame === 1)
    return (
      <div className="tri-slides">
        {[0, 1].map((offset) => (
          <div key={offset} className="tri-shift">
            <div className="j-token-row">
              {tokens.map((word, i) => (
                <span key={word} className={i < offset || i >= offset + 3 ? 'j-ignored' : ''}>
                  {word}
                </span>
              ))}
            </div>
            <small>{offset === 0 ? '✓ 집계 · 가운데가 나는' : '제외 · 가운데가 사과를'}</small>
          </div>
        ))}
      </div>
    )
  return (
    <div className="tri-groups">
      {['어제', '오늘'].map((day, i) => (
        <div key={day}>
          <b>{day} 나는</b>
          <div className="j-token-row">
            {Array.from({ length: 4 }, (_, n) => (
              <span className={i && n ? 'tri-banana' : ''} key={n}>
                {i && n ? '바나나' : '사과'}
              </span>
            ))}
          </div>
          <small>{frame === 2 ? '관측 4건' : i ? '바나나를 3/4 = 75%' : '사과를 4/4 = 100%'}</small>
        </div>
      ))}
    </div>
  )
}

function Editor({ steps }: { steps: StepState }) {
  const [data, showData] = useState(false)
  const [selected, select] = useState<number | null>(null)
  const { frame, seek, controls } = useSteps(steps, frames.length, '코드')
  const step = frames[frame]
  function reset() {
    showData(false)
    select(null)
  }
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        {[historyFile, trigramFile].map((file) => (
          <button
            key={file.name}
            aria-pressed={data === (file === historyFile)}
            onClick={() => {
              select(null)
              showData(file === historyFile)
            }}
          >
            {file.name}
            <span className="j-role">{file.role}</span>
          </button>
        ))}
      </aside>
      <section className="j-editor">
        <SourceFile
          file={data ? historyFile : trigramFile}
          highlighted={data ? [] : step.lines}
          selected={selected}
          inspect={select}
        />
        <section className="j-shell">
          <small>터미널　/　실행 예시</small>
          <code>$ python trigram.py</code>
          <div className="j-output j-rise" key={frame} aria-live="polite">
            {step.output}
          </div>
          <div onClickCapture={reset}>{controls}</div>
        </section>
      </section>
      <section className="j-preview">
        {data ? (
          <>
            <small>학습 데이터　/　8줄</small>
            <h2>두 모델에 같은 문장을 줍니다.</h2>
            <p>
              처음 네 줄은 ‘어제’, 뒤 네 줄은 ‘오늘’로 시작합니다. 날짜를 가리고 세면 사과를 5회, 바나나를 3회입니다.
            </p>
            <p>이전 corpus.txt에는 시간 표현이 없어 이 실험의 집계에서는 제외했습니다.</p>
          </>
        ) : (
          <>
            <small>학습 과정　 /　{frame + 1} of 4</small>
            <h2>{step.title}</h2>
            <p>{step.note}</p>
            <WindowTrace frame={frame} />
            <p>history.txt를 열어 실제로 어떤 문장이 들어 있는지 확인해 보세요.</p>
            {frame < 3 && (
              <button
                onClick={() => {
                  reset()
                  seek(3)
                }}
              >
                결과 바로 보기
              </button>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function Compare() {
  const [day, choose] = useState<Day>('오늘')
  const yesterday = day === '어제'
  return (
    <>
      <div className="j-row">
        <div className="j-choices">
          {(['어제', '오늘'] as const).map((value) => (
            <button
              key={value}
              aria-pressed={day === value}
              onClick={() => {
                choose(value)
              }}
            >
              {value} 나는
            </button>
          ))}
        </div>
        <small>같은 데이터 8줄　 /　 최고 확률만 추천 · 동률은 모두 표시</small>
      </div>
      <p>
        각 메모에서 단어를 선택해 문장을 완성하세요. 선택할 때마다 색이 칠해진 문맥과 확률표가 바뀝니다.{' '}
        {!yesterday && '각 모델이 추천하는 첫 단어를 비교해 보세요.'}
      </p>
      <div className="j-duo tri-results">
        {['Bigram', 'Trigram'].map((name, i) => {
          return (
            <section className="j-surface" key={name}>
              <small>
                {i === 0 ? '기존' : '변경'}　/　{name}
              </small>
              <CompletionMemo key={day} file={historyFile} prefix={day + ' 나는'} width={i === 0 ? 1 : 2} compare />
            </section>
          )
        })}
      </div>
      <p>
        {yesterday
          ? '첫 추천은 두 모델이 같지만 근거는 다릅니다. Bigram은 8건 중 5건, Trigram은 4건 중 4건을 근거로 추천합니다.'
          : '첫 단어를 고를 때 시간을 무시하면 사과가 더 자주 나옵니다. 오늘의 네 문장만 보면 바나나가 더 자주 나와 추천이 바뀝니다.'}
      </p>
    </>
  )
}

function Unseen({ onBackup }: { onBackup: () => void }) {
  const [selected, inspect] = useState<number | null>(null)
  const [answer, set] = useState<boolean | null>(null)
  const [fallback, toggle] = useState(false)
  function changeVersion() {
    inspect(null)
    if (!fallback) onBackup()
    toggle(!fallback)
  }
  return (
    <>
      <div className="j-duo">
        <section className="j-surface">
          <small>테스트 입력　 /　 학습에 없던 문맥</small>
          <div className="j-token-row">
            <span>내일</span>
            <span>나는</span> → ?
          </div>
          <h2>추천이 사라졌습니다. 원인이 뭘까요?</h2>
          <p>history.txt에서 ‘어제 나는’과 ‘오늘 나는’은 각각 네 번, ‘내일 나는’은 한 번도 등장하지 않았습니다.</p>
          <div className="j-choices">
            <button aria-pressed={answer === false} onClick={() => set(false)}>
              두 후보가 50%로 동률이다
            </button>
            <button aria-pressed={answer === true} onClick={() => set(true)}>
              확률을 계산할 근거가 없다
            </button>
          </div>
          {answer !== null && (
            <p role="status">
              {!answer
                ? '동률을 확인하려면 관측값이 필요합니다. 다시 골라 보세요.'
                : '맞아요. 분모가 0이라 비율을 구할 수 없습니다. 문맥이 길수록 이런 빈칸이 늘어날 수 있습니다.'}
            </p>
          )}
        </section>
        <section className="j-surface">
          <small>고객 화면　 /　 예외 처리</small>
          {fallback ? (
            <CompletionMemo file={historyFile} prefix="내일 나는" width={1} />
          ) : (
            <div className="j-paper">
              <small>내 메모</small>
              <div>내일 나는 │</div>
              <small>추천 단어 없음</small>
            </div>
          )}
          <button aria-pressed={fallback} onClick={changeVersion}>
            {fallback ? 'Trigram만 사용하기' : '처음 보는 문맥에서 Bigram 사용하기'}
          </button>
          <p>
            {fallback
              ? '‘내일’을 제외하고 ‘나는’ 뒤의 8건을 다시 봅니다. 첫 추천은 사과를 62.5%입니다. 하지만 내일에 관한 정보는 반영되지 않습니다.'
              : '문맥을 찾지 못할 때 한 토큰만 보는 모델로 돌아가는 방법을 백오프라고 합니다. 버튼으로 적용해 보세요.'}
          </p>
          {answer && fallback && (
            <div className="j-output j-rise">
              <strong>과제 완료</strong>
              <br />
              익숙한 조합에는 두 토큰을, 처음 보는 조합에는 한 토큰을 사용해 추천을 복구했습니다.
            </div>
          )}
        </section>
      </div>
      <div className="j-ide">
        <aside>
          <small>▾　MY-AI</small>
          <button aria-pressed="true" onClick={() => inspect(1)}>
            backoff.py<span className="j-role">빈 문맥 재조회</span>
          </button>
        </aside>
        <section className="j-editor">
          <SourceFile
            file={backupFile(fallback)}
            selected={selected}
            inspect={inspect}
            highlighted={fallback ? [3, 4, 5, 6] : [2]}
          />
        </section>
        <section className="j-preview">
          <small>입력 고정　/　내일 나는</small>
          <h2>{fallback ? '한 토큰으로 재조회' : '두 토큰만 조회'}</h2>
          <p>
            {fallback
              ? '후보를 복구했지만 내일에 대한 기록은 여전히 0건입니다.'
              : '두 토큰의 기록이 없으면 빈 목록에서 멈춥니다.'}
          </p>
          <button onClick={changeVersion}>{fallback ? '기존 코드로 복원' : '백오프 코드 적용하기'}</button>
        </section>
      </div>
    </>
  )
}

export default function Trigram({ stage, steps, onBackup }: { stage: number; steps: StepState; onBackup: () => void }) {
  if (stage === 0) return <Mission />
  if (stage === 1) return <Editor steps={steps} />
  if (stage === 2) return <Compare />
  return <Unseen onBackup={onBackup} />
}
