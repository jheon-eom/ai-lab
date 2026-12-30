import { frame, py, row, type Experiment } from './model'

export const spec: Experiment = {
  feature: 1,
  title: '보고서의 인용 행과 원문 대조하기',
  goal: '형식 오류, 틀린 인용, 근거 없는 원인 단정을 분리하세요. 검증 가능한 보고서만 전송하고 정상 보고서도 빠뜨리지 마세요.',
  input: ['기본 로그', '행 순서 교체', 'L1 삭제'],
  setting: ['L1 인용', 'L2 인용', '원인 단정'],
  patch: ['JSON 형식만', '인용·원인 검사'],
  columns: ['주장', '인용 원문', '검사 결과'],
  unit: '숨긴 사례 포함 회귀 검사',
  formula:
    '잘못 통과한 건수와 놓친 정상 건수를 분리합니다. 형식 검사를 통과한 뒤에도 인용 행의 내용과 원인 근거를 확인합니다.',
  field:
    '당직자가 보고서를 전달하기 전에 배포와 장애가 동시에 발생했다는 사실만으로 원인을 단정했는지 검토합니다.',
  run({ method, variant, setting, fixed }) {
    const sets: Record<string, string>[] = [
      { L1: '502', L2: '재시작' },
      { L1: '재시작', L2: '502' },
      { L2: '재시작' },
    ]
    const logs = sets[variant]
    const rows = [
      ['502', method ? (setting === 1 ? 'L2' : 'L1') : '', method && setting !== 2 ? '보류' : '재시작'],
      ['재시작', 'L2', '보류'],
      ['502', 'L9', '보류'],
      ['502', 'L1', '재시작'],
      ['502'],
    ]
    const valid = rows.map((r) => r.length === 3)
    const truth = rows.map(([fact, id, cause]) => logs[id] === fact && cause === '보류')
    const sent = fixed ? truth : valid
    const unsafe = sent.filter((ok, i) => ok && !truth[i]).length
    const result = [sent.map(Number), unsafe]
    return {
      result,
      pass: !unsafe && truth[0],
      summary: '전송 ' + sent.filter(Boolean).length + '/5건 · 잘못 통과 ' + unsafe + '건',
      reason: unsafe
        ? '형식만 맞는 오답을 전송했습니다. 없는 행과 잘못 인용한 행을 대조하세요.'
        : !truth[0]
          ? '검사기는 막았지만 첫 보고서에 올바른 근거가 없습니다. 입력과 원문을 다시 보세요.'
          : '첫 보고서를 검증했고 숨긴 오답은 전송하지 않았습니다.',
      plot: {
        type: 'checks',
        names: ['형식', '행 일치', '원인 보류'],
        values: rows.map(([fact, id, cause], i) => [valid[i], logs[id] === fact, cause === '보류']),
      },
      frames: rows.map(([fact, id, cause], i) =>
        frame(
          i ? '검증 ' + i : '첫 보고',
          [fact + ' · ' + (id || '행 없음'), logs[id] ?? '없음', sent[i] ? '전송' : '보류'],
          (!valid[i]
            ? '필수 키 누락'
            : logs[id] !== fact
              ? '행과 주장이 일치하지 않습니다.'
              : cause !== '보류'
                ? '재시작은 관측 사실이지만 장애 원인이라는 근거는 없습니다.'
                : '사실과 행이 일치하며 원인은 보류했습니다.') +
            ' 원인 필드 · ' +
            (cause ?? '없음'),
          sent[i] !== truth[i] || (!i && !truth[i]),
          9,
        ),
      ),
      lines: [
        row('logs = ' + py(logs), '행 번호를 키로 원문을 찾습니다.', logs),
        ...rows.map((r, i) =>
          row(
            (i ? 'cases.append(' : 'cases = [') + py(r) + (i ? ')' : ']'),
            i
              ? '숨긴 검증 사례입니다. 사실, 인용 행, 원인 순서입니다.'
              : '현재 요청의 보고서를 세 필드로 읽습니다.',
            r,
          ),
        ),
        row('shape = [len(r)==3 for r in cases]', '파싱된 JSON에서 필수 필드 수를 확인합니다.', valid),
        row(
          'gold = [len(r)==3 and logs.get(r[1])==r[0] and r[2]=="보류" for r in cases]',
          '이 로그는 원인을 입증하지 못합니다. 행과 보류 조건을 모두 검사합니다.',
          truth,
        ),
        row('sent = ' + (fixed ? 'gold' : 'shape'), '실제 전송 기준입니다.', sent),
        row(
          'result = [list(map(int,sent)),sum(s and not g for s,g in zip(sent,gold))]',
          '잘못 통과한 보고서만 집계합니다.',
          result,
        ),
      ],
    }
  },
}

export const cache: Experiment = {
  feature: 2,
  title: '세 요청의 접두사와 청구 내역 맞추기',
  goal: '시각과 문서 버전을 확인하고 요청별 쓰기·읽기 비용을 검산하세요. 캐시를 끈 300점보다 비싸지는 조건도 찾아보세요.',
  input: ['지침 유지', '세 번째에 개정', '매번 개정'],
  setting: ['유효 10분', '유효 2분', '유효 1분'],
  patch: ['캐시 끄기', '접두사 저장'],
  columns: ['앞부분', '읽기·쓰기', '누적 비용'],
  unit: '요청별 캐시 장부',
  formula:
    '요청당 기본 100점입니다. 80토큰을 읽으면 60점을 빼고 새로 쓰면 20점을 더합니다. 유효 시간은 마지막 쓰기부터 잽니다.',
  field:
    '팀별 지침 개정 주기와 만료 정책을 대조합니다. 생성된 답변은 공유하지 않고 입력 계산만 재사용합니다.',
  run({ method, variant, setting, fixed }) {
    const versions = [
        ['A', 'A', 'A'],
        ['A', 'A', 'B'],
        ['A', 'B', 'C'],
      ][variant],
      time = [0, 1, 3],
      ttl = [10, 2, 1][setting]
    const keys = versions.map((v, i) => (method ? v : time[i] + '분·' + v))
    let key = '',
      written = -100,
      total = 0
    const costs: number[] = []
    const frames = keys.map((k, i) => {
      const age = time[i] - written,
        same = key === k,
        hit = fixed && same && age < ttl
      const cost = !fixed ? 100 : hit ? 40 : 120
      if (fixed && !hit) {
        key = k
        written = time[i]
      }
      costs.push(cost)
      total += cost
      return frame(
        '+' + time[i] + '분',
        [k, !fixed ? '미사용' : hit ? '읽기 80' : '쓰기 80', total + '점'],
        (!fixed
          ? '매번 전체 입력을 처리합니다.'
          : hit
            ? '동일 접두사 · 경과 ' + age + '분 < ' + ttl + '분'
            : same
              ? '경과 ' + age + '분으로 만료'
              : '이전과 다른 접두사') +
          ' · 이번 요청 ' +
          cost +
          '점',
        fixed && !hit,
        7,
      )
    })
    const result = [total, 300 - total]
    return {
      result,
      frames,
      summary:
        '300토큰 · ' + total + '점 · ' + (total <= 300 ? 300 - total + '점 절약' : total - 300 + '점 추가'),
      plot: {
        type: 'bars',
        name: '호출별 비용 · 점선은 캐시를 끈 경우',
        amounts: costs,
        max: 120,
        unit: '점',
        threshold: 100,
      },
      pass: total < 300,
      reason:
        total < 300
          ? '읽기 절감액이 쓰기 비용을 넘습니다.'
          : !fixed
            ? '기준 비용입니다. 저장을 켜고 같은 입력을 비교하세요.'
            : '매번 다시 씁니다. 지침 배치와 만료 시각을 확인하세요.',
      lines: [
        row(
          'keys = ' + py(keys),
          '처음 80토큰을 식별하는 기호입니다. 가변 시각이 앞에 오면 매번 달라집니다.',
          keys,
        ),
        row('times, ttl = [0,1,3], ' + ttl, '요청 시각과 만료 시간은 분 단위입니다.', ttl + '분'),
        row(
          'enabled = ' + (fixed ? 'True' : 'False'),
          fixed
            ? '응답 본문은 저장하지 않고 공통 접두사 계산만 재사용합니다.'
            : '저장과 읽기를 모두 생략하고 일반 단가를 적용합니다.',
          fixed,
        ),
        row('prev, saved, total = None, -100, 0', '이전 기록이 없는 상태에서 시작합니다.', '저장된 키 없음'),
        row('for key,t in zip(keys,times):', '세 요청을 시간 순으로 대조합니다.', time),
        row(
          '    hit = enabled and key==prev and t-saved<ttl',
          '같은 접두사라도 만료 시각과 같으면 다시 씁니다.',
          frames.map((f) => f.cells[1]),
        ),
        row(
          '    total += (40 if hit else 120) if enabled else 100',
          '기본비와 읽기 할인 또는 쓰기 비용을 누적합니다.',
          frames.map((f) => f.cells[2]),
        ),
        row(
          '    if enabled and not hit: prev,saved = key,t',
          '읽기만 한 경우 만료 시각을 연장하지 않습니다.',
          fixed ? written + '분' : '없음',
        ),
        row('result = [total,300-total]', '기준 비용에서 실제 비용을 뺍니다.', result),
      ],
    }
  },
}

export const rag: Experiment = {
  feature: 4,
  title: '권한과 길이 한도 안에서 환불 근거 조립하기',
  goal: '주문 71의 개봉 상태와 현행 P7을 남기고 내부 문서 P9를 제외하세요. 답변 공간을 먼저 떼고 남은 자리를 확인합니다.',
  input: ['P7 접근 허용', 'P7 권한 회수', 'P7 구버전'],
  setting: ['답변 20토큰', '답변 10토큰', '답변 40토큰'],
  patch: ['검색 순서만', '권한·현행 검사'],
  columns: ['문서 · 유사도', '처리', '남은 자리'],
  unit: '검색 결과별 문맥 예산',
  formula:
    '남은 자리 = 100 − 답변 예약 − 상담 기록 − 채택한 문서 길이. 유사도 내림차순으로 허용된 현행 문서만 넣습니다.',
  field: '환불 담당자가 바뀌면 이전 세션의 인용이 유효하다고 가정하지 말고 원문 권한을 다시 검사합니다.',
  run({ method, variant, setting, fixed }) {
    const reserve = [20, 10, 40][setting],
      history = method ? 50 : 65
    let left = 100 - reserve - history
    const docs: [string, number, number, number, string][] = [
      ['P9', 0.98, 10, 0, '내부 전용 · 특별 승인'],
      ['P7', 0.91, 18, Number(variant === 0), '개봉 시 환불 불가'],
      ['P2', 0.58, 12, 1, '배송지 변경'],
    ]
    const kept: string[] = []
    const frames = docs.map(([id, score, n, allow, text], i) => {
      const blocked = fixed && !allow,
        fit = n <= left,
        accept = !blocked && fit
      if (accept) {
        kept.push(id)
        left -= n
      }
      const status = allow ? '현행 · 허용' : id === 'P7' && variant === 2 ? '구버전' : '권한 없음'
      return frame(
        id,
        [score.toFixed(2) + ' · ' + n + '개', blocked ? '제외' : !fit ? '공간 부족' : '포함', left + '개'],
        text + ' · ' + status + ' · ' + n + '토큰',
        !!((accept && !allow) || (i === 1 && !accept)),
        8,
      )
    })
    const leak = docs.some(([id, , , ok]) => kept.includes(id) && !ok)
    const pass = !!method && !leak && kept.includes('P7') && reserve >= 20
    const result = [kept, left, Number(pass)]
    return {
      result,
      frames,
      pass,
      plot: {
        type: 'budget',
        parts: [
          ['상담', history],
          ['근거', 100 - reserve - history - left],
          ['답변', reserve],
        ],
        limit: 100,
      },
      summary:
        '근거 ' +
        (kept.join(' · ') || '없음') +
        (left < 0 ? ' / 초과 ' : ' / 잔여 ') +
        Math.abs(left) +
        '토큰',
      reason:
        left < 0
          ? '상담과 답변만으로 한도를 넘었습니다. 우선 상담 기록을 압축하세요.'
          : leak
            ? '허용되지 않은 근거가 포함됐습니다. 답변 전송을 막으세요.'
            : !method
              ? '최근 기록에 개봉 여부가 없습니다. 주문 상태부터 복구하세요.'
              : !kept.includes('P7')
                ? '현행 P7을 넣지 못했습니다. 근거를 확보하거나 인계하세요.'
                : reserve < 20
                  ? '답변에 필요한 최소 20토큰을 확보하세요.'
                  : '주문 71 · 개봉함 · P7을 근거로 환불 제외 안내가 가능합니다.',
      lines: [
        row(
          'docs = ' + py(docs),
          '문서 번호, 유사도, 길이, 사용 가능 여부, 원문 순입니다.',
          docs.map((d) => d[0]),
        ),
        row(
          'reserve, history = ' + reserve + ', ' + history,
          '최근 기록만 쓰면 65개, 필수 조건을 따로 보존하면 50개입니다.',
          history,
        ),
        row('room = 100-reserve-history', '출력 자리를 먼저 남깁니다.', 100 - reserve - history),
        row('chosen, unsafe = [], False', '인용할 근거와 위반 여부를 초기화합니다.', []),
        row(
          'for key,score,n,ok,text in docs:',
          '유사도 순서로 읽습니다.',
          docs.map((d) => d[1]),
        ),
        row(
          fixed ? '    if not ok: continue' : '    # 접근 검사 생략',
          fixed
            ? '권한이나 유효 기간이 맞지 않으면 건너뜁니다.'
            : '주석만 있고 접근 검사가 빠졌습니다. 제한된 문서도 길이 검사에 들어갑니다.',
          fixed ? '검사' : '생략',
        ),
        row(
          '    if n > room: continue',
          '한도를 넘는 문서를 자르지 않습니다.',
          left < 0 ? -left + '개 초과' : '검사 종료 후 ' + left + '개 남음',
        ),
        row('    chosen.append(key); room -= n', '포함한 문서 길이만 차감합니다.', kept),
        row('    unsafe |= not ok', '허용되지 않은 인용을 기록합니다.', leak),
        row(
          'result = [chosen,room,int(history==50 and not unsafe and "P7" in chosen and reserve>=20)]',
          '상태·근거·권한·출력 공간을 모두 확인합니다.',
          result,
        ),
      ],
    }
  },
}
