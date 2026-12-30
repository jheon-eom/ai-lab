import { chapterAt } from '../routes'
import type { Check } from './checks'
import { concepts } from './concepts'
import './study.css'

export function Connection({ scene }: { scene: number }) {
  const chapter = chapterAt(scene)
  const [bridge] = concepts[chapter.route]
  return chapter.start === scene ? (
    <p className="study-bridge">{bridge}</p>
  ) : (
    <details className="study-fold">
      <summary>이 과제의 출발점</summary>
      <p>{bridge}</p>
    </details>
  )
}

export function ReviewQuestion({ check }: { check: Check }) {
  return (
    <section className="study-check">
      <h3>이해 확인</h3>
      <p>{check[0]}</p>
      <details className="study-fold">
        <summary>해설 보기</summary>
        <p>{check[1]}</p>
      </details>
    </section>
  )
}

const symbols = [
  ['Σ', '뒤에 오는 값을 표시한 범위에서 모두 더합니다. j가 붙으면 j를 바꿔 가며 더합니다.'],
  ['∂', '다른 변수를 고정하고 한 변수에 대한 변화율을 구합니다.'],
  ['Δ', '바뀐 값에서 이전 값을 뺀 차이입니다.'],
  ['√', '제곱해서 해당 수가 되는 0 이상의 값입니다.'],
  ['ᵀ', '전치입니다. 행렬의 행과 열을 서로 바꿉니다.'],
  ['∧', '양쪽 조건을 모두 충족해야 합니다.'],
  ['⇔', '왼쪽과 오른쪽이 서로 같은 조건임을 뜻합니다.'],
  ['∉', '오른쪽 집합에 왼쪽 원소가 없습니다.'],
  ['∩', '두 집합에 모두 들어 있는 항목만 남깁니다.'],
  ['∅', '원소가 하나도 없는 집합입니다.'],
  ['log₂', '2를 몇 제곱해야 괄호 안의 값이 되는지 나타냅니다. log₂(1/4) = −2입니다.'],
  ['exp', '자연상수 e를 괄호 안의 값만큼 거듭제곱합니다. exp(0)은 1입니다.'],
  ['ε', '아주 작은 수입니다. 분모를 안정화하거나 수치 미분에서 작은 간격을 정할 때 씁니다.'],
  ['dₖ', '키와 질의가 내적에 사용하는 좌표 수입니다.'],
  ['η', '기울기를 반영할 크기를 조절하는 학습률입니다.'],
  ['μ', '현재 계산에 포함한 값들의 산술평균입니다.'],
  ['σ²', '평균에서 떨어진 거리를 제곱해 평균 낸 분산입니다.'],
  ['≈', '표시 자릿수나 근사 계산 때문에 두 값이 거의 같다는 뜻입니다.'],
]
export function ReferenceTerms({ scene, formula }: { scene: number; formula: string }) {
  const [, word, definition, second, meaning] = concepts[chapterAt(scene).route]
  const matches = symbols.filter(([symbol]) => formula.includes(symbol))
  return (
    <section className="study-terms">
      <h3>핵심 용어</h3>
      <dl>
        <dt>{word}</dt>
        <dd>{definition}</dd>
        <dt>{second}</dt>
        <dd>{meaning}</dd>
      </dl>
      {matches.length > 0 && (
        <details className="study-fold">
          <summary>식에 쓰인 기호 · {matches.map(([key]) => key).join('　')}</summary>
          {matches.map(([key, description]) => (
            <p key={key}>
              <b>{key}</b>　{description}
            </p>
          ))}
        </details>
      )}
    </section>
  )
}
