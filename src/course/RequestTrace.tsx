import { Passage } from './Passage'
import { useState } from 'react'
import { Choices } from './Controls'
import type { Lesson } from './lessons/types'
import './requestTrace.css'

const pieces = [
  ['401', '1521', '0.82', '−0.14'],
  ['을', '312', '0.31', '0.72'],
  ['␣반환', '8912', '−0.25', '0.53'],
]
const rounds = [
  [['return', 80], ['throw', 12], ['status', 5], ['기타', 3]],
  [['공백', 90], ['(', 6], [';', 3], ['기타', 1]],
  [['401', 86], ['403', 8], ['400', 4], ['기타', 2]],
] as const
const call = { type: 'tool_use', id: 'tool_01', name: 'search', input: { query: 'return 401' } }
const result = {
  type: 'tool_result',
  tool_use_id: call.id,
  content: 'auth.ts:18 · if (!session) return 401',
}

function Prediction() {
  const [index, setIndex] = useState(0)
  return (
    <div className="rq-frame">
      <div>검색어에서 예측할 위치</div>
      <Choices label="검색어의 토큰 위치" choices={[[0, '1 · return'], [1, '2 · 공백'], [2, '3 · 401']]}
        value={index} change={setIndex} />
      <div aria-live="polite" aria-atomic="true">
        <div className="rq-output">지금까지 만든 검색어
          <b>{['', 'return', 'return␣'][index]}<em>{['return', '␣', '401'][index]}</em></b>
        </div>
        {rounds[index].map(([word, percent], i) => (
          <div className="rq-bar" key={word}>
            <span>{word}</span>
            <div><div style={{width: percent + '%'}} /></div>
            <span>{percent}%</span>
            <span>{i === 0 && '선택'}</span>
          </div>
        ))}
      </div>
      <small>가상의 확률 분포 · 각 위치의 합계 100%. 여기서는 매번 가장 높은 후보를 골라 return → 공백 → 401 순서로 검색어를 완성합니다.</small>
    </div>
  )
}

function Block({data}: {data: typeof call | typeof result}) {
  return (
    <pre>{JSON.stringify(data, null, 2).split(/(".*?")/g).map((part, i, all) =>
      i % 2 ? <span key={i} className={all[i+1].startsWith(':') ? 'rq-key' : 'rq-value'}>{part}</span> : part
    )}</pre>
  )
}

export function RequestTrace({details}: {details: NonNullable<Lesson['details']>}) {
  const [tokens, vectors, prediction, tools] = details
  return (
    <div className="rq">
      <h3>01 · 글자에서 토큰 ID와 벡터로</h3>
      <Passage text={tokens} />
      <div className="rq-frame">
        <div>“이 저장소에서 <b>401을 반환</b>하는 줄을 찾아 줘.”</div>
        <div className="rq-pieces">
          {pieces.map(([text, id, a, b]) => (
            <div key={id}>
              <b>{text}</b>
              <span aria-hidden="true">↓</span>
              <strong>ID {id}</strong>
              <span aria-hidden="true">↓</span>
              <div aria-label="벡터 예시">[{a}, {b}, …]</div>
            </div>
          ))}
        </div>
        <small>␣는 공백입니다. 토큰 경계와 ID, 벡터 값은 설명을 위해 만든 예시입니다.</small>
      </div>
      <Passage text={vectors} />
      <h3>02 · 다음 토큰의 확률은 어떻게 바뀔까?</h3>
      <Passage text={prediction} />
      <p>모델이 검색 도구를 선택하고 검색어를 쓰는 순간을 확대해 봅시다.</p>
      <p className="rd-followup">위치를 바꾸면 앞서 만든 토큰에 따라 후보가 달라집니다.</p>
      <Prediction />
      <h3>03 · 앱이 받은 검색 요청과 돌려준 결과</h3>
      <Passage text={tools} />
      <div className="rq-frame">
        <div><b>모델 → 앱</b>　검색 요청</div>
        <Block data={call} />
        <div className="rq-run">↓　앱이 권한을 확인하고 저장소 검색</div>
        <div><b>앱 → 모델</b>　검색 결과</div>
        <Block data={result} />
        <small>요청의 id와 결과의 tool_use_id가 모두 tool_01입니다. 여러 검색을 요청해도 이 값으로 각 결과의 짝을 찾습니다.</small>
      </div>
    </div>
  )
}
