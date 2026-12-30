import { useState } from 'react'
import { chapterAt } from '../routes'
import { Choices } from '../Choices'
import { initial, predict } from '../neuronData'
import { calculate, devices, duration } from '../matrixData'
import { forward as mlp } from '../mlpData'
import { embed } from '../embeddingData'
import { softmax } from '../softmaxData'
import { batchNames, fmt, step } from '../backpropData'
import { simulate } from '../optimizerData'
import { evaluate, names } from '../languageData'
import { memo } from '../rnnData'
import { project } from '../qkvData'
import { attention } from '../attentionData'
import { maskRun } from '../maskData'
import { headsRun, pair } from '../headsData'
import { positionRun } from '../positionData'
import { blockRun, variants, vec } from '../blockData'
import { decode, nameIds } from '../decoderData'
import { firstIds, strategies, review } from '../cleanData'
import { assessBatch, plans, reserve } from '../bpeData'
import type { WorkshopStep } from '../workshops'

type Demo = { prompt: string; options: string[]; compute: (i: number) => string; interpret: string }
function demo(prompt: string, options: string[], compute: Demo['compute'], interpret: string): Demo {
  return { prompt, options, compute, interpret }
}
function example(scene: number, workshop?: WorkshopStep): Demo {
  if (workshop) {
    const exp = workshop.experiment
    return demo(
      '업무 방식과 입력을 고정하고 처리 조건만 바꿉니다.',
      exp.setting,
      (i) => {
        const input = { method: 1, variant: 0, setting: i }
        return [
          workshop.lab.choices[1] + ' · ' + exp.input[0],
          ...exp.patch.map((name, k) => name + ' → ' + exp.run({ ...input, fixed: !!k }).summary),
        ].join('\n')
      },
      exp.formula,
    )
  }
  const route = chapterAt(scene).route
  switch (route) {
    case 'start':
      return demo(
        '첫 조각에 따라 다음 1위가 어떻게 달라질까요?',
        ['우산', '방수', '여벌'],
        (i) => ['우산 → 을 · 82%', '방수 → 신발 · 61%', '여벌 → 양말 · 58%'][i],
        '이 수치는 바로 다음 토큰의 예시 확률입니다. 추천한 물건이 실제로 필요할 확률을 나타내지 않습니다.',
      )
    case 'day-one':
      return demo(
        '사과 3건, 바나나 1건에 바나나 사례를 더합니다.',
        ['추가 0건', '추가 1건', '추가 2건'],
        (i) =>
          '사과 3 / ' +
          (4 + i) +
          ' = ' +
          300 / (4 + i) +
          '%\n바나나 ' +
          (1 + i) +
          ' / ' +
          (4 + i) +
          ' = ' +
          (100 * (1 + i)) / (4 + i) +
          '%',
        '사과의 관측 횟수가 같아도 분모가 커져 비율이 줄어듭니다.',
      )
    case 'trigram':
      return demo(
        '같은 여덟 문장에서 바나나가 나온 비율입니다.',
        ['나는', '오늘 나는', '내일 나는'],
        (i) => ['3 / 8 = 37.5%', '3 / 4 = 75%', '0 / 0 → 추정 불가\n한 단어로 백오프 → 3 / 8'][i],
        '백오프한 값에는 내일이라는 단서가 들어 있지 않습니다.',
      )
    case 'sampling':
      return demo(
        '사과 25%, 바나나 75%인 분포에서 추첨합니다.',
        ['0.24', '0.25', '0.99'],
        (i) => (i === 0 ? '0 ≤ 0.24 < 0.25 → 사과를' : '0.25 ≤ ' + [0.24, 0.25, 0.99][i] + ' < 1 → 바나나를'),
        '구간의 길이가 선택 확률을 정합니다. 세 예시는 경계 설명용입니다.',
      )
    case 'evaluation':
      return demo(
        '매번 정답에 같은 확률을 줬다고 가정합니다.',
        ['50%', '25%', '12.5%'],
        (i) =>
          '−log₂(' + 1 / 2 ** (i + 1) + ') = ' + (i + 1) + '비트\nPPL = 2^' + (i + 1) + ' = ' + 2 ** (i + 1),
        '확률이 절반이 되면 손실은 1비트 늘고 PPL은 두 배가 됩니다.',
      )
    case 'neuron':
      return demo(
        '오늘, 직전 사과에서 직전 과일의 가중치만 바꿉니다.',
        ['−2', '−1', '0'],
        (i) => {
          const r = predict({ ...initial, historyWeight: i - 2 })
          return '2 + (' + r.history + ') − 1 = ' + r.score + '\n추천 · ' + r.result
        },
        '0을 지나면서 추천이 뒤집힙니다. 직전 과일이 바나나라면 이 가중치의 영향은 사라집니다.',
      )
    case 'matrix':
      return scene === chapterAt(scene).end - 1
        ? demo(
            '세 후보를 한 묶음으로 계산하는 가상 시간입니다.',
            ['1건', '8건', '32건'],
            (i) =>
              devices
                .map(
                  (d) =>
                    d.name +
                    ' · ' +
                    d.setup +
                    ' + 올림(' +
                    [3, 24, 96][i] +
                    ' / ' +
                    d.lanes +
                    ') = ' +
                    duration([1, 8, 32][i], d) +
                    '칸',
                )
                .join('\n'),
            '묶음이 작으면 준비 시간이 계산 시간보다 클 수 있습니다.',
          )
        : demo(
            '초기 가중치에서 입력을 바꿉니다.',
            ['[1, 1]', '[1, 0]', '[0, 1]'],
            (i) => {
              const r = calculate(i, 1)
              return r.formulas.join('\n') + '\n추천 · ' + r.winners
            },
            '위에서부터 사과, 바나나, 귤입니다. 각 행은 같은 두 입력을 받습니다.',
          )
    case 'mlp':
      return demo(
        '입력 [1, 0]에서 비선형 변환의 효과를 봅니다.',
        ['활성화 없음', 'ReLU 적용'],
        (i) => {
          const r = mlp(1, i + 1)
          return '차이 [' + r.raw + '] → 은닉값 [' + r.hidden + ']\n합 − 0.5 = ' + r.score + ' → ' + r.output
        },
        '한쪽 방향의 음수를 먼저 없애면 반대 방향의 양수가 남습니다.',
      )
    case 'embedding':
      return demo(
        'v2 표를 고정하고 ‘오늘 나는’의 인코더를 바꿉니다.',
        ['v1 인코더', 'v2 인코더'],
        (i) => {
          const r = embed(0, i)
          return 'ID [' + r.ids + '] → ' + r.read.join(' ') + '\n벡터 [' + r.x + '] → ' + r.result
        },
        '같은 입력 문자열이어도 ID를 읽는 쪽의 어휘와 맞지 않으면 다른 단어로 처리됩니다.',
      )
    case 'softmax':
      return demo(
        '두 후보의 점수 차이와 확률을 대조합니다.',
        ['[0, 0]', '[4, 0]', '[1004, 1000]'],
        (i) => {
          const r = softmax(
            [
              [0, 0],
              [4, 0],
              [1004, 1000],
            ][i],
          )
          return (
            '최댓값 빼기 → [' +
            r.shifted +
            ']\n확률 → ' +
            r.probabilities.map((p) => (100 * p).toFixed(2) + '%').join(' · ')
          )
        },
        '두 점수의 차이가 같으면 확률도 같습니다.',
      )
    case 'backprop':
      return demo(
        '학습률 0.2에서 정답만 바꿉니다.',
        batchNames,
        (i) => {
          const r = step(i)
          return '∂L/∂z ≈ ' + fmt(r.dz) + '\n∂L/∂w ≈ ' + fmt(r.dw) + '\n새 w ≈ ' + fmt(r.after.weight)
        },
        '정답이 달라지면 같은 입력과 가중치에서 출발해도 갱신 방향이 달라질 수 있습니다.',
      )
    case 'optimizer':
      return demo(
        '첫 기울기와 학습률 0.2를 고정합니다.',
        ['경사하강법', 'Adam'],
        (i) => {
          const r = simulate(i)[0]
          return (
            '기울기 ' +
            fmt(r.g) +
            ' → 방향 ' +
            fmt(r.direction) +
            '\n0.5 − 0.2 × (' +
            fmt(r.direction) +
            ') ≈ ' +
            fmt(r.after.weight)
          )
        },
        'Adam은 보정한 제곱 평균의 제곱근으로 나눕니다. 같은 학습률이 같은 이동량을 뜻하지 않습니다.',
      )
    case 'language':
      return demo(
        '동일한 검증 메모 네 건에서 버전만 바꿉니다.',
        names,
        (i) => {
          const r = evaluate(i, 0)
          return (
            '1위 · ' +
            r.top +
            ' (' +
            (100 * r.confidence).toFixed(1) +
            '%)\n정답 ' +
            r.hits +
            '/4 · 평균 손실 ' +
            fmt(r.mean) +
            '비트'
          )
        },
        '1위가 같은 두 버전도 실제 정답에 준 확률이 달라 평균 손실이 달라집니다.',
      )
    case 'rnn':
      return demo(
        '같은 증빙을 읽고 남은 상태를 비교합니다.',
        ['앞쪽 단서', '뒤쪽 단서', '뒤쪽 · 연결 제거'],
        (i) => {
          const r = memo(false, i > 0, i === 2)
          return r.rows.map((row) => fmt(row.h)).join(' → ') + '\n최종 판단 · ' + r.output
        },
        '이 예시에서는 마지막 상태가 0.2 이상이어야 승인합니다.',
      )
    case 'qkv':
      return demo(
        '증빙이 없다는 기록에 증빙 여부를 묻습니다.',
        ['정상 투영', '키 교체', '값 제거'],
        (i) => {
          const r = project(0, true, i)
          return '점수 [' + r.scores + '] → ' + r.names[r.best] + '\n읽은 값 ' + r.value + ' · ' + r.result
        },
        '키를 바꾸면 위치가 달라지고 값 연결만 끊으면 위치는 맞아도 내용을 읽지 못합니다.',
      )
    case 'attention':
      return demo(
        '증빙 없음의 값 −1을 유지하고 주변 행을 바꿉니다.',
        ['기본 4행', '잡음 추가 6행'],
        (i) => {
          const r = attention(!!i, true, 0)
          return (
            '증빙 가중치 ' +
            fmt(r.weights[2]) +
            '\n행별 기여 ' +
            r.parts.map(fmt).join(' / ') +
            '\n합계 ≈ ' +
            fmt(r.out)
          )
        },
        '키가 0인 잡음 행도 Softmax의 분모에 포함됩니다. 값이 양수라면 출력의 부호까지 바꿀 수 있습니다.',
      )
    case 'mask':
      return demo(
        '마지막 토큰이 지연일 때 세 번째 위치를 계산합니다.',
        ['미래 차단', '미래 허용'],
        (i) => {
          const r = maskRun(2, !!i, false)
          return '미래 가중치 ' + fmt(r.future) + '\n세 번째 출력 ≈ ' + fmt(r.output[2])
        },
        '정답의 높은 점수를 미리 읽으면 평가가 좋아 보일 수 있습니다.',
      )
    case 'heads':
      return demo(
        '같은 두 지표에서 연결 방식을 바꿉니다.',
        ['정상', '같은 열 참조', '출력 경로 제거'],
        (i) => {
          const r = headsRun(false, i)
          return '헤드 결합 ' + pair(r.joined) + '\n출력 투영 ' + pair(r.result)
        },
        '출력 투영 전후를 대조하면 한 헤드의 신호가 어느 단계에서 사라졌는지 알 수 있습니다.',
      )
    case 'position':
      return demo(
        'RoPE에서 번호 이동과 기록 순서 교체를 구분합니다.',
        ['원래 순서', '번호만 +2', '기록 뒤집기'],
        (i) => {
          const r = positionRun(2, i === 1, i === 2)
          return (
            '위치 [' +
            r.pos +
            '] · 값 [' +
            r.values +
            ']\n내적 ' +
            r.dots.map(fmt).join(' / ') +
            '\n출력 ' +
            fmt(r.result)
          )
        },
        '번호를 함께 옮겨도 두 상대각은 유지됩니다. 기록을 뒤집으면 같은 가중치에 다른 값이 곱해집니다.',
      )
    case 'block':
      return demo(
        '동일한 입력에서 경로 하나씩을 바꿉니다.',
        variants,
        (i) => {
          const r = blockRun(i)
          return (
            '첫 잔차 뒤 ' +
            vec(r.h) +
            '\nMLP ' +
            vec(r.m) +
            '\n마지막 출력 ' +
            vec(r.y) +
            '\n보존 ' +
            r.hits +
            '/3'
          )
        },
        'C를 기준으로 처음 달라지는 좌표를 보세요. 두 변환 사이의 값도 비교해야 원인을 좁힐 수 있습니다.',
      )
    case 'decoder':
      return demo(
        '같은 예시 투영에서 생성 상한을 바꿉니다.',
        ['2토큰', '3토큰', '4토큰'],
        (i) => {
          const r = decode(0, i + 2)
          return nameIds(r.generated) + '\n본문 ' + r.hits + '/3 · ' + (r.ended ? 'EOS 확인' : '길이 제한')
        },
        '본문이 모두 있어도 종료 신호를 생성할 자리가 필요합니다.',
      )
    case 'clean':
      return demo(
        '같은 추천기에서 평가 자료를 바꿉니다.',
        strategies,
        (i) => {
          const ids = firstIds(i),
            r = review(ids)
          return (
            '평가 ' +
            ids.join(' · ') +
            '\n적중 ' +
            r.hits +
            '/' +
            ids.length +
            ' · 구성 오류 ' +
            r.errors +
            '건'
          )
        },
        '제외할 자료를 빼면 점수의 분모도 바뀝니다. 모델 버전 자체는 그대로입니다.',
      )
    case 'bpe':
      return demo(
        '같은 세 요청과 20회 병합 어휘를 사용합니다.',
        plans.slice(0, 4),
        (i) => {
          const r = assessBatch(i)
          return (
            r.batches
              .map(
                (b) =>
                  b.length +
                  ' + ' +
                  reserve +
                  ' = ' +
                  (b.length + reserve) +
                  ' · ' +
                  (b.fits ? '통과' : '초과'),
              )
              .join('\n') +
            '\n경로 전달 ' +
            r.delivered +
            '/3'
          )
        },
        '총합이 작아도 한 호출에서 60토큰을 넘으면 그 묶음은 전달되지 않습니다.',
      )
    default:
      throw new Error('Missing workshop for ' + route)
  }
}
export default function Calculator({ scene, workshop }: { scene: number; workshop?: WorkshopStep }) {
  const [choice, choose] = useState(0)
  const { prompt, options, compute, interpret } = example(scene, workshop)
  return (
    <div className="study-demo">
      <small>독립 예시 · 본문 선택은 유지됩니다.</small>
      <p>{prompt}</p>
      <Choices label="참고서 계산 조건" items={options} value={choice} change={choose} />
      <div className="j-output" aria-live="polite">
        {compute(choice)}
      </div>
      <p>{interpret}</p>
    </div>
  )
}
