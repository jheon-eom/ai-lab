import { Vocabulary } from './Vocabulary'
import { CompletionMemo } from './CompletionMemo'
import { useState } from 'react'
import { useSteps, type StepState } from './Steps'

import { bigramFiles } from './bigramFiles'
import { SourceFile } from './SourceFile'

const frames = [
  {
    name: '공백으로 토큰 분리',
    lines: [4],
    out: '나는  /  사과를  /  좋아한다',
    note: '첫 줄을 공백으로 나눕니다. 각 덩어리를 토큰 하나로 봅니다.',
  },
  {
    name: '이웃한 토큰을 짝짓기',
    lines: [5],
    out: '나는 → 사과를  ·  사과를 → 좋아한다',
    note: '바로 이웃한 토큰끼리 짝을 만듭니다. 네 줄 모두에 반복합니다.',
  },
  {
    name: '‘나는’ 뒤에 온 토큰 세기',
    lines: [6, 7],
    out: '사과를 3회  ·  바나나를 1회',
    note: '‘나는’에서 시작하는 쌍만 골라 세었습니다. 이제 횟수를 비율로 바꿉니다.',
  },
  {
    name: '전체 횟수로 나누기',
    lines: [8, 9, 10],
    out: '사과를 3/4 = 75%  ·  바나나를 1/4 = 25%',
    note: '',
  },
]
type Props = {
  context: string
  setContext: (value: string) => void
  steps: StepState
  scene: number
  guess: string
  setGuess: (value: string) => void
  extra: boolean
  setExtra: (value: boolean) => void
}

function Choices({ items, value, choose }: { items: string[]; value: string; choose: (s: string) => void }) {
  return (
    <div className="j-choices">
      {items.map((item) => (
        <button key={item} aria-pressed={item === value} onClick={() => choose(item)}>
          {item}
        </button>
      ))}
    </div>
  )
}

function Probabilities({ extra }: { extra: boolean }) {
  return (
    <div className="j-chart" key={String(extra)}>
      {['사과를', '바나나를'].map((word, i) => {
        const percent = extra ? 50 : i ? 25 : 75
        return (
          <div key={word}>
            {word}
            <div>
              <i style={{ width: percent + '%' }} />
            </div>
            <b>
              {extra ? '3/6' : i ? '1/4' : '3/4'} · {percent}%
            </b>
          </div>
        )
      })}
    </div>
  )
}

function Context({ extra, context: answer, setContext: set }: Props) {
  return (
    <>
      <div className="j-duo">
        <section className="j-surface">
          <small>같은 모델　 /　 데이터 {extra ? 6 : 4}줄</small>
          <h2>
            어제 나는 ___
            <br />
            오늘 나는 ___
          </h2>
          <p>두 입력에서 다음 단어의 확률은?</p>
          <Choices items={['같다', '다르다', '이유 보기']} value={answer} choose={set} />
        </section>
        <section className="j-surface" aria-live="polite">
          {answer ? (
            <>
              <small>고객 화면　 /　 메모 두 개</small>
              <div className="j-paper">
                {['어제', '오늘'].map((day) => (
                  <div key={day}>
                    {day} 나는 <em>{extra ? '사과를 / 바나나를' : '사과를'}</em>
                  </div>
                ))}
              </div>
              <p>{extra ? '두 경우 모두 공동 1위인 두 단어를 추천합니다.' : '시간을 바꿔도 같은 단어를 추천합니다.'}</p>
            </>
          ) : (
            <>
              <small>힌트</small>
              <h2>모델이 읽는 범위를 예상해 보세요.</h2>
              <p>첫 토큰은 바뀌었지만 마지막 토큰은 같습니다.</p>
            </>
          )}
        </section>
      </div>
      {answer && (
        <section className="j-surface j-rise">
          <h2>
            {answer === '다르다'
              ? '사람은 차이를 읽지만, 이 모델은 마지막 토큰만 봅니다.'
              : '마지막 토큰이 둘 다 ‘나는’이어서 분포가 같습니다.'}
          </h2>
          <Probabilities extra={extra} />
          <strong>접속 문의로 돌아가 볼까요?</strong>
          <p>
            ‘어제 나는’과 ‘오늘 나는’처럼 두 오류 로그도 마지막 단어가 같습니다. 점검 항목을 구분할 단어를 찾아보세요.
          </p>
        </section>
      )}
    </>
  )
}

function Workspace({ steps, scene, guess, setGuess, extra, setExtra }: Props) {
  const predict = scene === 4
  const coding = scene === 5
  const changed = scene === 6 && extra
  const [vocabulary, showVocabulary] = useState(false)
  const [python, open] = useState(coding)
  const { frame, seek, controls } = useSteps(steps, frames.length, '코드')
  const step = frames[frame]
  const ready = !predict && (!coding || frame === 3)
  const files = bigramFiles(changed)
  const [selected, select] = useState<number | null>(null)
  function showFile(isPython: boolean) {
    showVocabulary(false)
    select(null)
    open(isPython)
  }
  return (
    <div className="j-ide">
      <aside>
        <small>▾　MY-AI</small>
        {files.slice(0, predict ? 1 : 2).map(({ name, role }, i) => (
          <button
            key={name}
            aria-pressed={!vocabulary && python === !!i}
            onClick={() => {
              showFile(!!i)
            }}
          >
            {name}
            <span className="j-role">{role}</span>
          </button>
        ))}
        {predict && (
          <button
            aria-pressed={vocabulary}
            onClick={() => {
              select(null)
              showVocabulary(true)
            }}
          >
            vocab.py<span className="j-role">어휘와 ID 변환</span>
          </button>
        )}
      </aside>
      <section className="j-editor">
        {vocabulary ? (
          <Vocabulary />
        ) : (
          <>
            <SourceFile
              file={files[python ? 1 : 0]}
              highlighted={python ? (coding ? step.lines : []) : changed ? [5, 6] : []}
              selected={selected}
              inspect={select}
            />
            <section className="j-shell">
              <small>터미널　 /　 실행 예시</small>
              <code>$ {predict ? 'cat corpus.txt' : 'python bigram.py'}</code>
              {coding ? (
                <>
                  <div aria-live="polite">
                    <strong>{step.name}</strong>
                    <div key={frame} className="j-output j-rise">
                      {step.out}
                    </div>
                  </div>
                  <div onClickCapture={() => showFile(true)}>{controls}</div>
                  {!ready && (
                    <button
                      className="j-text"
                      onClick={() => {
                        showFile(true)
                        seek(3)
                      }}
                    >
                      결과 바로 보기 →
                    </button>
                  )}
                </>
              ) : predict ? (
                '학습 데이터 4줄을 불러왔습니다.'
              ) : (
                '학습 예시 ' + (changed ? 6 : 4) + '줄 · bigram.py 변경 없음'
              )}
              {ready && <Probabilities extra={changed} />}
              {ready && (
                <p>
                  ‘사과를’은 전체 {changed ? '18개 중 3개(16.7%)' : '12개 중 3개(25%)'}입니다. ‘나는’ 바로 뒤만 세면{' '}
                  {changed ? '3/6(50%)' : '3/4(75%)'}입니다. 추천에는 뒤의 비율을 씁니다.
                </p>
              )}
            </section>
          </>
        )}
      </section>
      <section className="j-preview">
        {predict ? (
          <>
            <small>첫 미션　 /　 문장 자동 완성</small>
            <h2>나는 ___</h2>
            네 문장에서 더 자주 나온 말을 골라 보세요.
            <Choices items={['사과를', '바나나를', '잘 모르겠어요']} value={guess} choose={setGuess} />
            <p aria-live="polite">
              {guess === '잘 모르겠어요' ? '한 줄씩 같이 확인해요. ' : guess ? '예상을 기록했어요. ' : ''}
              바로 앞 토큰으로 다음 말을 예측하는 Bigram 모델을 추가해 봅시다.
            </p>
            <p>추천표에 없는 말은 어떻게 될까요? vocab.py에서 사전에 등록된 표기를 확인하세요.</p>
            <button onClick={() => { select(null); showVocabulary(!vocabulary) }}>
              {vocabulary ? '예문으로 돌아가기' : '단어와 ID 실험 열기'}
            </button>
          </>
        ) : !ready ? (
          <>
            <small>자동 완성 준비 중　{frame + 1} / 4</small>
            <h2>{step.name}</h2>
            <p>{step.note}</p>
          </>
        ) : (
          <>
            <small>고객 화면　 /　 v{changed ? '0.2' : '0.1'}</small>
            <h2>문장 자동 완성</h2>
            <CompletionMemo key={String(changed)} file={files[0]} prefix="나는" width={1} />
            <p>가장 확률이 높은 단어를 추천합니다. 공동 1위는 모두 표시합니다.</p>
            {changed && <p>‘나는’ 뒤의 두 후보가 각각 50%로 공동 1위입니다.</p>}
            {coding ? (
              <strong>
                {guess === '사과를'
                  ? '예상과 같아요.'
                  : guess === '바나나를'
                    ? '바나나를 고르셨군요. 네 줄 중 한 줄에서 나왔어요.'
                    : '단어를 선택하면 그 뒤에 올 말이 나타납니다.'}
              </strong>
            ) : (
              <>
                <p>
                  {changed
                    ? '사과는 3회 그대로지만 전체가 6회로 늘었어요.'
                    : '바나나 문장 두 줄을 추가하면 추천은 어떻게 될까요?'}
                </p>
                <button
                  onClick={() => {
                    setExtra(!changed)
                    showFile(false)
                  }}
                >
                  {changed ? '원본 4줄로 복원' : '+ 바나나 문장 2줄 추가'}
                </button>
              </>
            )}
          </>
        )}
      </section>
    </div>
  )
}

export function FirstPractice(props: Props) {
  return props.scene === 7 ? <Context {...props} /> : <Workspace {...props} />
}
