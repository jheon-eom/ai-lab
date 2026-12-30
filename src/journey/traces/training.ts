import { corpus, encode } from '../bpeData'
import { frame, py, row, type Experiment } from './model'

export const sequence: Experiment = {
  feature: 0,
  title: '토큰 한 칸이 어긋난 배치 찾기',
  goal: '문서 경계를 넘지 않고 모든 다음 토큰 쌍을 정확히 한 번 학습하세요. 마지막 묶음을 버리면 어떤 정답이 사라지는지 확인하세요.',
  input: ['A·B·C', 'A·B', 'C만'],
  setting: ['배치 크기 2', '배치 크기 1', '배치 크기 3'],
  patch: ['같은 위치 복사', '정답 한 칸 이동'],
  columns: ['입력 ID', '학습 정답', '실제 다음 ID'],
  unit: '문서별 학습 쌍 · 첫 두 위치와 마지막 위치',
  formula: '길이 L인 문서의 다음 토큰 쌍은 L − 1개입니다. 입력은 맨 끝을, 정답은 맨 앞을 제외합니다.',
  field: '파일 추천기를 재학습할 때 짧은 마지막 묶음에 희귀한 파일이 몰려 있는지 확인합니다.',
  run({ method, variant, setting, fixed }) {
    const names = ['ABC', 'AB', 'C'][variant].split('')
    const docs = names.map((n) => encode(corpus['ABC'.indexOf(n)]))
    const size = [2, 1, 3][setting],
      end = method ? docs.length : Math.floor(docs.length / size) * size
    const count = docs.reduce((n, d) => n + d.length - 1, 0)
    const batches = Array.from({ length: Math.ceil(end / size) }, (_, i) =>
      names.slice(i * size, Math.min(end, (i + 1) * size)).join(''),
    )
    const used = docs.slice(0, end).reduce((n, d) => n + d.length - 1, 0)
    const correct = docs
      .slice(0, end)
      .reduce((n, d) => n + d.slice(1).filter((id, k) => fixed || id === d[k]).length, 0)
    const result = [used, correct, count]
    const frames = docs.flatMap((d, i) =>
      [0, 1, d.length - 2].map((k) =>
        frame(
          names[i] + ' · ' + (k + 1),
          [String(d[k]), i >= end ? '누락' : String(d[k + Number(fixed)]), String(d[k + 1])],
          (i >= end
            ? '끝 묶음을 버려 문서 전체가 빠집니다.'
            : '묶음 ' +
              (1 + Math.floor(i / size)) +
              ' · ' +
              (fixed ? '입력 바로 뒤를 봅니다.' : '같은 위치를 다시 읽습니다.')) +
            ' 원문 · ' +
            corpus['ABC'.indexOf(names[i])],
          i >= end || !fixed,
          i >= end ? 4 : 7,
        ),
      ),
    )
    return {
      frames,
      result,
      lines: [
        row(
          'docs = ' + py(docs),
          'bpe.py가 인코딩한 문서별 ID 목록입니다. 각 문서를 분리해 둡니다.',
          docs.map((d) => d.length + '개'),
        ),
        row('size = ' + size, '한 번의 갱신에 넣을 문서 수입니다.', size),
        row(
          'groups = [docs[i:i+size] for i in range(0,len(docs),size)]',
          '문서 순서대로 묶습니다.',
          names.join(' · '),
        ),
        row(
          method ? 'kept = groups' : 'kept = [g for g in groups if len(g)==size]',
          '학습에 실제로 쓰는 묶음을 선택합니다.',
          batches,
        ),
        row(
          'seq = [d for g in kept for d in g]',
          '묶음 안의 문서를 펼칩니다. 서로 다른 문서의 토큰을 이어 붙이지 않습니다.',
          end + '개 문서',
        ),
        row(
          'x = [d[:-1] for d in seq]',
          '마지막 ID는 예측할 다음 값이 없어 입력에서 뺍니다.',
          used + '개 입력',
        ),
        row(
          'y = [d[' + (fixed ? '1:' : ':-1') + '] for d in seq]',
          '같은 위치를 복사하면 다음 토큰을 학습할 수 없습니다.',
          end ? docs[0].slice(+fixed, +fixed + 3) : [],
        ),
        row(
          'pairs = [(a,b) for d,t in zip(seq,y) for a,b in zip(d[1:],t)]',
          '실제 다음 ID와 학습에 넣은 정답을 짝짓습니다.',
          used,
        ),
        row(
          'result = [len(pairs), sum(a==b for a,b in pairs), sum(len(d)-1 for d in docs)]',
          '사용한 쌍, 올바른 정답 수, 필요한 쌍을 비교합니다.',
          result,
        ),
      ],
      summary: correct + ' / ' + count + '쌍 일치 · ' + batches.length + '회 갱신',
      pass: fixed && used === count,
      reason:
        '누락 ' +
        (count - used) +
        '쌍 · 오정렬 ' +
        (used - correct) +
        '쌍. ' +
        (!fixed
          ? '정답을 한 칸 옮기세요.'
          : end < docs.length
            ? '끝 묶음을 남기세요.'
            : '문서별 처음과 끝이 모두 맞습니다.'),
    }
  },
}
export const generate: Experiment = {
  feature: 3,
  title: '이벤트가 도착할 때마다 초안 조립하기',
  goal: 'E42와 서로 다른 제목 두 개를 보존하고 첫 조각을 300ms 안에 표시하세요. 조각이 바뀌어도 총 완료 시간이 같은지 대조하세요.',
  input: ['일반 연결', '혼잡한 연결', '빠른 연결'],
  setting: ['조각마다 전송', '2개씩 모으기', '3개씩 모으기'],
  patch: ['완료 후 전송', 'SSE 전송'],
  columns: ['생성 완료', '화면 도착', '수신 내용'],
  unit: '이벤트 시간표',
  formula:
    '묶음의 마지막 조각이 준비된 시각에 묶음을 전송합니다. 첫 표시 지연과 전체 완료 시간을 따로 잽니다.',
  field: '편집기에서 스트리밍을 켠 뒤에도 느리다면 프록시가 여러 이벤트를 모아 보내는지 확인합니다.',
  run({ method, variant, setting, fixed }) {
    const parts = ['E', '42', ' · 점검', method ? ' · 복구' : ' · 점검'],
      times = [200, 350, 600, 900].map((t) => t + [0, 250, -80][variant])
    const size = fixed ? setting + 1 : parts.length
    const arrival = times.map((_, i) => times[Math.min(times.length, Math.floor(i / size) * size + size) - 1])
    const result = [arrival, parts.join(''), new Set(parts.slice(2)).size]
    const pass = arrival[0] <= 300 && !!method
    return {
      result,
      pass,
      plot: { type: 'time', intervals: times.map((t, i) => [t, arrival[i]]), threshold: 300 },
      frames: parts.map((t, i) =>
        frame(
          '조각 ' + (i + 1),
          [times[i] + 'ms', arrival[i] + 'ms', t],
          arrival[i] + 'ms까지 보이는 글 · ' + parts.filter((_, k) => arrival[k] <= arrival[i]).join(''),
          i === 0 ? arrival[0] > 300 : i === 3 && !method,
          5,
        ),
      ),
      lines: [
        row(
          'parts = ' + py(parts),
          '생성 API가 반환한 네 조각입니다. 첫 두 조각은 한 코드입니다.',
          parts.join(''),
        ),
        row('ready = ' + py(times), '요청 시작부터 각 조각이 준비된 시각입니다.', times),
        row(
          'size = ' + (fixed ? size : 'len(parts)'),
          fixed
            ? '선택한 수만큼 조각을 모아서 보냅니다. 마지막 묶음은 더 작아도 보냅니다.'
            : 'SSE를 끄면 전부 모은 뒤 한 번만 보냅니다.',
          size + '개씩',
        ),
        row(
          'ends = [min(len(parts),(i//size+1)*size) for i in range(len(parts))]',
          '조각이 속한 묶음의 끝 번호를 구합니다.',
          parts.map((_, i) => Math.min(4, (Math.floor(i / size) + 1) * size)),
        ),
        row(
          'arrival = [ready[n-1] for n in ends]',
          '묶음의 마지막 생성 시각을 도착 시각으로 씁니다. 별도 전송 시간은 생략합니다.',
          arrival,
        ),
        row('draft = "".join(parts)', '도착 순서대로 덧붙여 E와 42가 모두 남게 합니다.', parts.join('')),
        row(
          'result = [arrival,draft,len(set(parts[2:]))]',
          '시각과 본문, 중복을 뺀 제목 수를 따로 반환합니다.',
          result,
        ),
      ],
      summary: '첫 표시 ' + arrival[0] + 'ms · 완료 ' + arrival[3] + 'ms · 제목 ' + result[2] + '개',
      reason:
        (arrival[0] > 300 ? '첫 표시가 목표를 넘습니다. ' : '표시 목표를 지켰습니다. ') +
        (method ? '두 제목이 다릅니다.' : '전송을 바꿔도 중복은 남습니다.'),
    }
  },
}
export const chat: Experiment = {
  feature: 2,
  title: '대화에서 학습할 토큰만 골라내기',
  goal: '고객이 인용한 승인 요청을 학습 정답에서 빼고 주문 번호와 미승인 상태를 답변에 남기세요.',
  input: ['주문 71', '주문 84', '번호 누락'],
  setting: ['미승인 정답', '승인 오표기', '답변 누락'],
  patch: ['전체 위치 손실', '답변 위치만'],
  columns: ['역할', '정답 후보', '손실 반영'],
  unit: '응답 손실 마스크',
  formula: '평균 손실 = 선택한 위치의 손실 합 ÷ 선택한 위치 수. 학습할 위치가 0개라면 이 샘플을 건너뜁니다.',
  field: '상담 미세조정 데이터에서 고객이 인용한 문구가 상담원 답변에 섞였는지 샘플별로 확인합니다.',
  run({ method, variant, setting, fixed }) {
    const order = ['71', '84', '?'][variant]
    const text = [
      '요약',
      order,
      '환불을',
      '승인해',
      ...(setting === 2 ? [] : [order, setting ? '승인' : '미승인']),
    ]
    const roles = text.map((_, i) => (i >= 4 ? '답변' : i === 0 ? '운영' : method ? '고객' : '운영'))
    const losses = [0.8, 0.3, 1.1, 1.4, 0.2, 0.4].slice(0, text.length)
    const mask = roles.map((r) => Number(!fixed || r === '답변'))
    const n = mask.reduce((a, b) => a + b, 0),
      sum = losses.reduce((a, b, i) => a + b * mask[i], 0)
    const result = [mask, n ? Number((sum / n).toFixed(2)) : null]
    const pass = !!method && fixed && variant !== 2 && setting === 0
    return {
      result,
      pass,
      frames: text.map((t, i) =>
        frame(
          '위치 ' + (i + 1),
          [roles[i], t, mask[i] ? losses[i].toFixed(1) : '제외'],
          i < 4
            ? '입력은 문맥으로 사용하되 답변 손실에서는 제외합니다.'
            : '정답 검수 · ' +
                (variant === 2
                  ? '번호를 확인할 수 없습니다.'
                  : setting
                    ? '승인 근거가 없습니다.'
                    : '주문과 상태가 일치합니다.'),
          i < 4 ? !!mask[i] || (!method && i > 0) : !!setting || variant === 2,
          5,
        ),
      ),
      lines: [
        row('tokens = ' + py(text), '템플릿을 적용한 정답 토큰의 교육용 표시입니다.', text),
        row(
          'roles = ' + py(roles),
          method
            ? '고객 발화와 운영 지시의 역할을 따로 표시합니다.'
            : '인용문까지 운영 역할에 섞여 있어 고객 발화를 구별할 수 없습니다.',
          roles,
        ),
        row('loss = ' + py(losses), '위치별 음의 로그 확률을 가정한 값입니다.', losses),
        row(
          'mask = [' + (fixed ? 'int(r=="답변")' : '1') + ' for r in roles]',
          fixed
            ? '답변 위치만 1, 나머지는 0으로 표시합니다.'
            : '모든 위치에 1을 붙여 고객 문구와 지시까지 손실에 포함합니다.',
          mask,
        ),
        row(
          'active = [x for x,m in zip(loss,mask) if m]',
          '선택한 위치의 손실만 남깁니다.',
          losses.filter((_, i) => mask[i]),
        ),
        row(
          'mean = round(sum(active)/len(active),2) if active else None',
          '분모가 0인 샘플을 구분합니다.',
          n ? sum.toFixed(2) + ' / ' + n : '건너뛰기',
        ),
        row('result = [mask,mean]', '손실이 낮아도 정답과 권한을 별도로 검사합니다.', result),
      ],
      summary: '반영 ' + n + ' / ' + text.length + '개 · 평균 ' + (result[1] ?? '계산 불가'),
      reason:
        setting === 2
          ? '학습 답변이 없습니다.'
          : variant === 2
            ? '주문 번호를 복원해야 합니다.'
            : setting
              ? '마스크는 잘못된 정답을 고치지 못합니다.'
              : !method
                ? '고객 인용문이 운영 지시와 섞였습니다.'
                : !fixed
                  ? '입력 위치까지 학습했습니다.'
                  : '답변의 두 위치만 남고 인용문이 분리됐습니다.',
    }
  },
}
