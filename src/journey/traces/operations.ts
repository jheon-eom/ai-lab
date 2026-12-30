import { frame, py, row, type Experiment } from './model'

export const serve: Experiment = {
  feature: 0,
  title: '빈 슬롯에 다음 요청을 넣고 p95 다시 재기',
  goal: '동시에 접수된 10건을 두 슬롯으로 처리하세요. 지연 500ms 이내와 오환불 0건을 각각 검사하세요.',
  input: ['긴 요청과 짧은 요청 교차', '긴 요청 먼저', '전부 짧은 요청'],
  setting: ['한 토큰 30ms', '한 토큰 40ms', '한 토큰 60ms'],
  patch: ['고정 배치', '연속 배치'],
  columns: ['슬롯 · 길이', '시작 → 종료', '처리 결과'],
  unit: '요청별 실행 시간',
  formula:
    '모든 요청은 0ms에 도착합니다. 고정 배치는 두 요청을 모두 마친 뒤 새 묶음을 받고 연속 배치는 먼저 빈 슬롯을 사용합니다. 10건의 p95는 정렬한 10번째 값입니다.',
  field: '지연이 줄어도 특정 버전의 오환불이 남아 있다면 오류 고객군의 배포를 별도로 되돌립니다.',
  run({ method, variant, setting, fixed }) {
    const lengths = [
      [4, 1, 4, 1, 4, 1, 4, 1, 4, 1],
      [4, 4, 4, 4, 4, 1, 1, 1, 1, 1],
      Array(10).fill(1) as number[],
    ][variant]
    const tick = [30, 40, 60][setting],
      free = [0, 0],
      ends: number[] = []
    const intervals: [number, number][] = []
    let errors = 0
    const frames = lengths.map((n, i) => {
      if (!fixed && i % 2 === 0) free.fill(Math.max(...free))
      const slot = free[0] <= free[1] ? 0 : 1,
        start = free[slot],
        end = start + n * tick
      free[slot] = end
      ends.push(end)
      intervals.push([start, end])
      const bad = !method && [2, 7].includes(i)
      errors += Number(bad)
      return frame(
        '요청 ' + (i + 1),
        ['AB'[slot] + ' · ' + n + '개', start + ' → ' + end + 'ms', bad ? '오환불' : '정상'],
        start +
          ' + ' +
          n +
          ' × ' +
          tick +
          ' = ' +
          end +
          'ms · ' +
          (bad ? 'v2 환불 규칙 오류' : method && [2, 7].includes(i) ? '해당 고객군만 v1 복구' : 'v2 정상'),
        bad || end > 500,
        7,
      )
    })
    const p95 = Math.max(...ends),
      result = [ends, p95, errors]
    return {
      result,
      frames,
      plot: { type: 'time', intervals, threshold: 500 },
      summary: 'p95 ' + p95 + 'ms · 오환불 ' + errors + '건',
      pass: p95 <= 500 && !errors,
      reason:
        (p95 > 500 ? '배치 또는 처리 속도를 점검하세요. ' : '지연 목표를 지켰습니다. ') +
        (errors ? '버전 오류는 대기열 조정으로 해결되지 않습니다.' : '위험 오류가 없습니다.'),
      lines: [
        row('lengths = ' + py(lengths), '접수 순서대로 생성할 토큰 수입니다.', lengths),
        row(
          'tick, free, ends = ' + tick + ', [0,0], []',
          '한 토큰 시간과 두 슬롯의 다음 사용 시각을 초기화합니다.',
          tick + 'ms',
        ),
        row('for i,n in enumerate(lengths):', '접수 순서대로 배정합니다.', 10),
        row(
          fixed ? '    # 먼저 끝난 슬롯을 그대로 사용' : '    if i%2==0: free = [max(free)]*2',
          fixed
            ? '동기화 연산이 없습니다. 먼저 빈 슬롯에 다음 요청을 바로 배정합니다.'
            : '짝수 인덱스에서 두 슬롯의 시작을 이전 묶음의 마지막 완료 시각에 맞춥니다.',
          fixed ? '개별 완료' : '동시 시작',
        ),
        row(
          '    slot = free.index(min(free))',
          '가장 먼저 비는 슬롯을 고릅니다.',
          frames.map((f) => f.cells[0][0]),
        ),
        row('    free[slot] += n*tick', '배정된 슬롯에 생성 시간을 더합니다.', free),
        row('    ends.append(free[slot])', '도착이 0ms이므로 완료 시각과 지연이 같습니다.', ends),
        row(
          'errors = ' + (method ? '0' : 'len([3,8])'),
          '3번과 8번 고객군의 버전만 복구할 수 있습니다.',
          errors,
        ),
        row('result = [ends,sorted(ends)[9],errors]', '최근접 순위 방식으로 10번째 값을 가져옵니다.', result),
      ],
    }
  },
}

export const tools: Experiment = {
  feature: 5,
  title: '주문 1만 건을 상품별로 검산하기',
  goal: '전표 합계와 상품별 순매출을 따로 검산하세요. F의 환불을 빠뜨리거나 중복 차감하면 5위가 어떻게 달라지는지 살펴보세요.',
  input: ['환불 원장 정상', 'F 환불 누락', 'F 중복 전표'],
  setting: ['상위 5개', '상위 3개', '상위 6개'],
  patch: ['총매출 정렬', '환불 차감'],
  columns: ['매출 − 환불', '계산액', '순위'],
  unit: '상품별 집계 · 만 원',
  formula:
    '순매출 = 매출 − 환불. 전체를 검산한 다음 상위 k개를 자릅니다. 1만 건을 6개 상품으로 미리 묶은 실습 자료입니다.',
  field: '정산 자동화에서는 상위 상품만 보고 대사를 끝내지 않고 별도 전표의 전체 순매출과도 맞춥니다.',
  run({ method, variant, setting, fixed }) {
    const k = [5, 3, 6][setting],
      gross = method ? [30, 25, 21, 18, 12, 14] : [3, 1, 1, 0, 0, 4]
    const refunds = method ? [5, 4, 3, 2, 0, [6, 0, 12][variant]] : [0, 0, 0, 0, 0, 0]
    const net = gross.map((g, i) => g - (fixed ? refunds[i] : 0)),
      total = net.reduce((a, b) => a + b, 0)
    const order = Array.from('ABCDEF').sort((a, b) => net[b.charCodeAt(0) - 65] - net[a.charCodeAt(0) - 65])
    const top = order.slice(0, k).join(''),
      pass = !!method && total === 100 && top === 'ABCDE'
    const result = [net, total, top]
    return {
      result,
      pass,
      plot: {
        type: 'bars',
        name: fixed ? '환불 차감 후 상품별 금액' : '환불 차감 전 상품별 금액',
        amounts: net,
        max: Math.max(...gross),
        unit: '만원',
      },
      summary: top + ' · 합계 ' + total + '만 원 · 전표 차이 ' + (total - 100) + '만 원',
      reason: !method
        ? '원문 800건만 들어와 9,200건이 빠졌습니다.'
        : !fixed
          ? '환불 전 매출로 F가 상위에 들어왔습니다.'
          : variant
            ? 'F의 전표 번호와 중복 여부를 대조하세요.'
            : k !== 5
              ? '검산은 맞지만 요청한 개수와 다릅니다.'
              : '상위 5개와 전체 합계가 맞고 원문 전송이 없습니다.',
      frames: net.map((x, i) => {
        const id = 'ABCDEF'[i],
          rank = order.indexOf(id) + 1
        return frame(
          id,
          [gross[i] + ' − ' + (fixed ? refunds[i] : 0), x + '만 원', rank + '위'],
          (rank <= k ? '목록에 포함' : '목록에서 제외') +
            ' · ' +
            id +
            '의 환불 원장 ' +
            refunds[i] +
            '만 원 · ' +
            (method ? '전체 1만 건 기준' : '앞 800건 기준'),
          !method || (!fixed && refunds[i] > 0) || !!(variant && i === 5),
          4,
        )
      }),
      lines: [
        row('sales = ' + py(gross), 'A부터 F까지 매출입니다. 원문 전달은 앞 800건만 보입니다.', gross),
        row('refunds = ' + py(refunds), '각 상품의 환불 원장을 동일 순서로 읽습니다.', refunds),
        row('k = ' + k, '내부 검산용 미리보기입니다. 외부 도구 요청은 5개까지 허용합니다.', k),
        row(
          'net = ' + (fixed ? '[g-r for g,r in zip(sales,refunds)]' : 'sales.copy()'),
          fixed
            ? '같은 상품의 매출에서 환불을 차감합니다.'
            : '총매출 목록을 그대로 복사합니다. 환불 원장을 읽었지만 차감하지 않습니다.',
          net,
        ),
        row('total = sum(net)', '상위 목록을 잘라내기 전에 전표와 대조합니다.', total),
        row(
          'order = sorted(range(6),key=net.__getitem__,reverse=True)',
          '계산액이 같으면 상품 코드 순서를 유지합니다.',
          order,
        ),
        row('top = "".join("ABCDEF"[i] for i in order[:k])', '요청한 개수만큼 상품 코드만 꺼냅니다.', top),
        row(
          'result = [net,total,top]',
          '내부 검산 결과입니다. 모델에는 검증된 목록과 합계만 보냅니다.',
          result,
        ),
      ],
    }
  },
}

export const harness: Experiment = {
  feature: 1,
  title: '실패 기록을 따라 재시도와 인계 구분하기',
  goal: '첫 수정은 빈 배열에서 실패합니다. 같은 수정의 반복과 검증기 장애를 구별하고, 두 테스트를 모두 확인한 변경만 완료하세요.',
  input: ['정상 검증기', '두 번째 검사 중단', '기존 동작 회귀'],
  setting: ['200토큰', '100토큰', '300토큰'],
  patch: ['자체 완료 보고', '독립 검사와 중단'],
  columns: ['입력 · 비용', '독립 검사', '다음 상태'],
  unit: '작업 이력',
  formula:
    '수정 1회당 100토큰을 가정합니다. 새 실패 근거와 잔여 예산이 있을 때만 두 번째 수정을 허용합니다. 중단된 검사는 성공으로 세지 않습니다.',
  field: '배치 수정이 중단되면 마지막 변경 ID와 미확인 테스트를 사람에게 전달해 중복 실행을 막습니다.',
  run({ method, variant, setting, fixed }) {
    const budget = [200, 100, 300][setting]
    const tests = [
      '빈 배열 실패',
      !method ? '빈 배열 실패' : ['둘 다 통과', '검증 중단', '기존 동작 실패'][variant],
    ]
    const retry = !!(fixed && method && budget >= 200)
    const count = retry ? 2 : 1,
      ok = retry && variant === 0
    const state = !fixed ? '자체 완료' : ok ? '검증 완료' : '인계'
    const result = [count * 100, state, Number(ok)]
    const frames = [
      frame(
        '1차',
        ['기본 요청 · 100', fixed ? tests[0] : '생략', retry ? '재시도' : state],
        '변경 #1 · [2,4] → 3 · [] → 예외. 빈 배열은 0이어야 합니다.',
        !retry,
        4,
      ),
      frame(
        '2차',
        [retry ? '[] 첨부 · 100' : '실행 안 함', retry ? tests[1] : '미확인', state],
        !fixed
          ? '검사를 생략한 완료는 신뢰할 수 없습니다.'
          : !method
            ? '실패 입력이 없어 같은 수정 반복을 중단합니다.'
            : budget < 200
              ? '남은 예산이 없습니다.'
              : variant === 1
                ? '변경 #2의 테스트 기록이 없습니다. 재실행 전에 상태를 확인하세요.'
                : variant === 2
                  ? '[] → 0이지만 [2,4] → 0으로 회귀했습니다.'
                  : '[] → 0 · [2,4] → 3. 두 테스트가 모두 통과했습니다.',
        !ok,
        6,
      ),
    ]
    return {
      result,
      frames,
      pass: ok,
      plot: {
        type: 'bars',
        name: '수정별 누적 사용량 · 점선은 예산',
        amounts: [100, count * 100],
        max: 300,
        unit: '토큰',
        threshold: budget,
      },
      summary: state + ' · ' + count + '회 시도 · ' + count * 100 + ' / ' + budget + '토큰',
      reason: frames[1].detail,
      lines: [
        row(
          'budget, evidence = ' + budget + ', ' + (method ? 'True' : 'False'),
          '실패 입력 첨부와 총량 제한을 읽습니다.',
          budget,
        ),
        row('checks = ' + py(tests), '검증기를 호출했을 때 받을 준비된 검사 기록입니다.', tests),
        row('independent = ' + (fixed ? 'True' : 'False'), '자체 완료 보고를 독립 검사로 확인합니다.', fixed),
        row(
          'retry = independent and checks[0]!="둘 다 통과" and evidence and budget>=200',
          '실패 증거와 남은 비용을 확인합니다.',
          retry,
        ),
        row('used = 200 if retry else 100', '수정 횟수에 따라 토큰을 누적합니다.', count * 100),
        row(
          'verified = retry and checks[1]=="둘 다 통과"',
          '첫 시도가 실패한 이 사례에서는 재검사로만 완료할 수 있습니다.',
          ok,
        ),
        row(
          'state = "자체 완료" if not independent else ("검증 완료" if verified else "인계")',
          '검증 중단과 실패는 모두 인계합니다.',
          state,
        ),
        row('result = [used,state,int(verified)]', '누적 비용과 검증된 완료를 별도 기록합니다.', result),
      ],
    }
  },
}

export const deploy: Experiment = {
  feature: 1,
  title: '예보와 정산을 따로 검증하고 배포 범위 정하기',
  goal: '두 요청을 재생하고 근거·합계·예산을 모두 통과한 경우에만 전체 배포 후보로 남기세요. 한 업무가 실패했을 때 다른 업무도 중단해야 하는지 판단하세요.',
  input: ['오늘 예보', '어제 예보', '조회 실패'],
  setting: ['환불 원장 정상', '환불 누락', '검산 비용 증가'],
  patch: ['검사 없이 게시', '독립 검증'],
  columns: ['검사 근거', '누적 비용', '처리'],
  unit: '배포 전 검사',
  formula:
    '도구 경로는 조회와 집계 각 2점에 생성 10점씩을 더합니다. 재검산은 8점 추가입니다. 총예산 30점과 위험 오류 0건을 동시에 지킵니다.',
  field: '실제 배포에서는 한 경로의 검증기가 실패해도 나머지 경로를 분리해 유지할 수 있는지 먼저 점검합니다.',
  run({ method, variant, setting, fixed }) {
    const forecast = method ? ['오늘 08시', '어제 08시', '기록 없음'][variant] : '기록 없음'
    const amount = method && setting !== 1 ? 100 : 120
    const facts = [forecast === '오늘 08시', amount === 100]
    const prices = method ? [12, 12 + (setting === 2 ? 8 : 0)] : [20, 20]
    const spent = prices[0] + prices[1],
      limit = 30
    const send = facts.map((ok, i) => !fixed || (ok && (i ? spent : prices[0]) <= limit))
    const risky = send.filter((yes, i) => yes && !facts[i]).length
    const count = fixed ? send.filter(Boolean).length : 0
    const result = [send.map(Number), risky, count, spent]
    return {
      result,
      pass: count === 2,
      plot: {
        type: 'checks',
        names: ['근거 일치', '예산 이내', '검증 후 게시'],
        values: facts.map((ok, i) => [ok, (i ? spent : prices[0]) <= limit, fixed && send[i]]),
      },
      summary: '검증 후 게시 ' + count + '/2 · 위험 ' + risky + '건 · 예상 ' + spent + '점',
      reason: !fixed
        ? '결과가 우연히 맞더라도 검증 기록 없이 자동 배포할 수 없습니다.'
        : count === 2
          ? '두 경로 모두 기준을 지켰습니다. 장애 접수 사례에서 중단 조건을 시험하세요.'
          : count === 1
            ? '통과한 경로만 제한 도입하고 다른 경로는 인계하세요.'
            : '자동 게시를 보류하고 근거를 다시 확보하세요.',
      frames: facts.map((ok, i) =>
        frame(
          i ? '정산' : '예보',
          [
            i ? amount + '만 원' : forecast,
            (i ? spent : prices[0]) + '점',
            send[i] ? (fixed ? '게시' : '무검증 게시') : '차단',
          ],
          (i ? '전표 120 − 20 = 100만 원과 비교합니다.' : '오늘 서울 08시 예보센터 기록만 허용합니다.') +
            (i && spent > limit ? ' 예상 총액이 30점을 넘어갑니다.' : ''),
          !ok || !fixed || !send[i],
          6,
        ),
      ),
      lines: [
        row('source, net = ' + py(forecast) + ', ' + amount, '출근길 조회 시각과 정산 후보입니다.', [
          forecast,
          amount,
        ]),
        row(
          'facts = [source=="오늘 08시",net==100]',
          '예보센터와 지역은 고정하고 시각과 전표를 대조합니다.',
          facts,
        ),
        row('prices = ' + py(prices), '예보와 정산의 비용을 각각 예약합니다.', prices),
        row('cost = [prices[0],sum(prices)]', '예보부터 처리할 때의 누적 예상액입니다.', spent),
        row('verify = ' + (fixed ? 'True' : 'False'), '출력 내용과 비용을 검사할지 고릅니다.', fixed),
        row(
          'send = [not verify or (ok and c<=30) for ok,c in zip(facts,cost)]',
          fixed
            ? '예산과 근거를 모두 충족한 경로만 게시합니다.'
            : 'not verify가 참이므로 근거와 예산을 확인하지 않고 모든 경로를 게시합니다.',
          send,
        ),
        row(
          'risk = sum(s and not ok for s,ok in zip(send,facts))',
          '게시한 내용 중 근거가 틀린 건수입니다.',
          risky,
        ),
        row(
          'result = [list(map(int,send)),risk,sum(send) if verify else 0,cost[-1]]',
          '게시 여부와 검증한 건수를 구분합니다.',
          result,
        ),
      ],
    }
  },
}
