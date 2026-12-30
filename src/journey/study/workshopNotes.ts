import { contrasts } from './contrasts'
import { briefs } from '../traces/briefs'
import { configuration } from '../traces'
import { evidence, variations } from '../workshopReview'
import type { RecordState } from '../workshopState'
import type { WorkshopStep } from '../workshops'
import type { Check } from './checks'
import { concepts } from './concepts'
import { rules } from './features'

type Notes = {
  theory: [concept: string, why: string, example: string, observe: string]
  check: Check
  reference: { intro: string; example: string; takeaway: string }
}
export function workshopNotes(step: WorkshopStep, s: RecordState = {}): Notes {
  const { lab, i, trial, experiment: exp } = step
  const [name, before, after, meaning, failure, success] = trial
  const [formula, limit] = rules[name]
  const { metric, checks } = evidence[lab.id]
  const [bridge, term] = concepts[lab.id]
  const contrast = contrasts[lab.id]
  if (i === 0) {
    const brief = briefs[lab.id]
    return {
      theory: [
        term,
        bridge,
        brief.source + '\n' + brief.records.map(([k, v]) => k + '　' + v).join('\n'),
        '예상한 답의 근거를 원자료에서 찾으세요. 첫 시도 후에는 ‘' +
          metric +
          '’ 항목과 비용을 따로 비교하세요.',
      ],
      check: contrast.check,
      reference: {
        intro: '이번 업무에서 확인할 지표는 ‘' + metric + '’입니다.',
        example:
          '품질 목표 · ' +
          lab.target +
          ' / ' +
          lab.target +
          '\n' +
          (lab.latency ? lab.latency.label + ' ≤ ' + lab.latency.max + 'ms\n' : '') +
          contrast.rule,
        takeaway: lab.limit,
      },
    }
  }
  if (i === 1) {
    const changed = !!s.edits?.[lab.trials.indexOf(trial)]
    return {
      theory: [
        name,
        meaning,
        '현재 ' +
          (changed ? '변경' : '기준') +
          ' 코드 · ' +
          (changed ? after : before) +
          '\n관찰한 동작 · ' +
          (changed ? success : failure),
        '버전을 바꾸기 전에 입력과 결과 중 무엇이 달라져야 하는지 예상하세요. ' + limit,
      ],
      check: [
        name +
          '에서 ' +
          (changed ? '기준 코드로 되돌리면' : '변경 코드를 적용하면') +
          ' 어떤 결과를 확인해야 할까요?',
        (changed ? failure : success) + '\n' + formula,
      ],
      reference: { intro: name + ' · ' + meaning, example: formula, takeaway: limit },
    }
  }
  if (i === 2) {
    const config = configuration(lab.id, s)
    const run = exp.run(config)
    const other = exp.run({ ...config, fixed: !config.fixed })
    const current = run.frames[Math.min(s.cursor ?? 0, run.frames.length - 1)]
    const inputs = [
      lab.choices[config.method],
      exp.patch[Number(config.fixed)],
      exp.input[config.variant],
      exp.setting[config.setting],
    ].join(' · ')
    return {
      theory: [
        exp.unit,
        exp.goal + ' ' + exp.formula,
        inputs + '\n' + current.label + ' · ' + current.detail,
        '현재 기록을 기준으로 저장하고 코드만 바꾸세요. ' +
          exp.columns.join(', ') +
          ' 중 가장 먼저 바뀐 값을 찾으세요.',
      ],
      check: [
        '같은 입력에 ‘' + exp.patch[Number(!config.fixed)] + '’을 적용하면 어떻게 될까요?',
        run.summary + ' → ' + other.summary + '\n' + other.reason,
      ],
      reference: {
        intro: exp.formula,
        example:
          current.label +
          ' · ' +
          exp.columns.map((label, index) => label + ' ' + current.cells[index]).join(' / ') +
          '\n' +
          current.line +
          '행　' +
          run.lines[current.line - 1].text +
          '\n' +
          run.summary,
        takeaway: run.reason,
      },
    }
  }
  if (i === 3) {
    const first = s.first ?? 0,
      retry = s.retry ?? 1
    const [a, b, c] = [lab.runs[first], lab.runs[retry], lab.runs[retry + 2]]
    const description =
      s.first === undefined || s.retry === undefined
        ? '계산 예시 · 미선택 항목은 기준 예시 사용'
        : '현재 선택'
    const delta = (from: typeof a, to: typeof a) =>
      '충족 수 ' +
      to[0] +
      ' − ' +
      from[0] +
      ' = ' +
      (to[0] - from[0]) +
      '\n비용 ' +
      to[2] +
      ' − ' +
      from[2] +
      ' = ' +
      (to[2] - from[2]) +
      '점'
    const version = s.usage?.[lab.trials.indexOf(trial)]
    return {
      theory: [
        name + ' · 효과 분리',
        '같은 입력에서 한 조건만 바꿔야 변화의 원인을 좁힐 수 있습니다. ‘' +
          lab.versions[0] +
          '’에서 사용법을 비교하고, 같은 사용법에서 시스템을 바꾸세요.',
        description +
          '\n' +
          lab.choices[retry] +
          '\n' +
          lab.versions[0] +
          ' → ' +
          b[3] +
          '\n' +
          lab.versions[1] +
          ' → ' +
          c[3],
        checks[s.cause ?? 0] + ' 개별 기능 실험과 기준 업무의 수치는 구분하세요.',
      ],
      check: [
        name + '의 ' + (version === 1 ? '기존' : '변경') + ' 방식을 쓰면 무엇을 확인해야 할까요?',
        (version === 1 ? failure : success) + '\n' + limit,
      ],
      reference: {
        intro: name + ' · ' + formula,
        example:
          description +
          '\n' +
          (first === retry ? '같은 사용법 유지' : '사용법만 변경') +
          '\n' +
          delta(a, b) +
          '\n\n시스템만 변경\n' +
          delta(b, c),
        takeaway:
          '차이는 바꾼 뒤에서 바꾸기 전을 뺀 값입니다. 충족 수가 늘어도 비용이 늘거나 위험 오류가 남을 수 있습니다. ' +
          lab.limit,
      },
    }
  }
  const variation = variations[lab.id]
  const selected = s.variation ?? 0
  const next = (selected + 1) % variation.options.length
  return {
    theory: [
      '새 업무의 판단 기준',
      contrast.transfer,
      lab.transfer[0] +
        '\n' +
        (s.transfer === undefined
          ? '비교할 선택 · ' + lab.transfer[1] + ' / ' + lab.transfer[2]
          : '선택 · ' + lab.transfer[1 + s.transfer] + '\n' + lab.transfer[3 + s.transfer]),
      variation.question,
    ],
    check: [
      '‘' + variation.options[next] + '’ 조건으로 바꾸면 판단 근거는 어떻게 달라질까요?',
      variation.explain(next),
    ],
    reference: {
      intro: variation.question,
      example:
        (s.variation === undefined ? '기준 예시' : '현재 선택') +
        ' · ' +
        variation.options[selected] +
        '\n' +
        variation.explain(selected),
      takeaway:
        '첫 업무와 다른 가정으로 계산합니다. ' +
        lab.transfer[1] +
        ' → ' +
        lab.transfer[3] +
        '\n' +
        lab.transfer[2] +
        ' → ' +
        lab.transfer[4],
    },
  }
}
