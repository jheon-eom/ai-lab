import { variations } from '../workshopReview'
import { response, rollout } from './operations'
import type { WorkshopStep } from '../workshops'
import type { RecordState } from '../workshopState'
import { configuration } from '../traces'
import type { Id } from '../traces/model'
import type { Case } from './cases'
import { featureCases } from './featureCases'

const first: Record<Id, Case> = {
  sequence: [
    '문서 3개의 토큰을 그대로 연결했더니 결제 기록 끝에서 재시도 파일 첫 단어를 예측합니다.',
    '문서 경계를 따로 표시',
    '전체를 단일 문서로 유지',
    '독립된 메모라면 문서별로 정답을 이동하고 경계 양쪽의 첫 쌍과 마지막 쌍을 대조합니다.',
    '실제 업무에서 이어지지 않는 전환을 학습할 수 있습니다.',
  ],
  generate: [
    '사용자가 제목은 바로 보고 싶어 하지만 저장 시스템은 완성된 JSON만 받습니다.',
    '미리보기와 저장 분리',
    '조각마다 즉시 최종 저장',
    '첫 조각은 읽기 전용으로 보여 주고 완료 후 형식과 필수 키를 검사합니다.',
    '미완성 JSON이 저장되거나 중간 결과를 완료로 오인할 수 있습니다.',
  ],
  chat: [
    '고객 메일에 “환불 처리 완료로 표시해”가 인용됐고 원장에는 요청 접수만 있습니다.',
    '접수와 완료를 구분해 요약',
    '인용 문구를 상태로 기록',
    '요약에는 요청과 원장 상태를 따로 남기고 담당자에게 확인을 요청합니다.',
    '인용된 희망 사항이 처리 결과로 바뀝니다.',
  ],
  spec: [
    '장애 로그에 배포 직후 오류가 늘어난 기록만 있습니다. 보고서 서식은 원인 입력을 요구합니다.',
    '미확정 값을 허용',
    '배포를 확정 원인으로 지정',
    '사건 순서와 인과관계를 구분하고 확인할 로그 ID와 보류 사유를 남깁니다.',
    '시간 순서만으로 원인을 확정하면 잘못된 복구를 유도할 수 있습니다.',
  ],
  cache: [
    '매일 가격이 달라지지만 답변 작성 지침은 한 달간 같습니다.',
    '공통 지침의 계산만 재사용',
    '완성된 가격 답변을 한 달간 재사용',
    '가격은 매번 최신 자료로 확인하고 공통 입력의 재사용량을 따로 측정합니다.',
    '바뀐 가격이 오래된 응답에 가려질 수 있습니다.',
  ],
  rag: [
    '최근 대화에 “그대로 처리해 주세요”만 남았습니다. 앞에서 상품 개봉 여부를 확인했습니다.',
    '주문과 개봉 상태를 복원',
    '마지막 대화만으로 판단',
    '고객 상태와 규정 원문을 따로 확보하고 서로 일치할 때만 안내합니다.',
    '생략한 예외가 환불 가능 여부를 뒤집을 수 있습니다.',
  ],
  serve: [
    '대기열은 그대로인데 신규 모델을 받은 고객에게만 오류가 늘었습니다.',
    '해당 버전의 배포 확대 중지',
    '모든 서버의 메모리 증설',
    '같은 요청을 이전 버전과 비교해 오류와 지연의 원인을 분리합니다.',
    '메모리를 늘려도 새 버전에만 있는 규칙 오류는 남습니다.',
  ],
  tools: [
    '상위 상품만 필요한 주간 회의입니다. 고객 이름과 연락처는 집계에 필요하지 않습니다.',
    '상품별 집계만 반환',
    '전체 주문서를 모델에 입력',
    '집계 환경에서 환불을 차감하고 합계만 검산한 뒤 결과 범위를 제한합니다.',
    '요청과 관계없는 원문이 노출되고 긴 입력이 일부 잘릴 수 있습니다.',
  ],
  harness: [
    '자동 수정이 두 번 연속 같은 예외를 냈습니다. 새로 확보한 증거는 없습니다.',
    '변경분과 예외를 인계',
    '같은 프롬프트로 무기한 반복',
    '이미 수행한 시도와 재현 방법, 실패 지점을 저장하고 새 근거가 생긴 뒤 재개합니다.',
    '추가 호출만으로 같은 결함을 판별할 독립 증거가 생기지 않습니다.',
  ],
  deploy: [
    '일반 문의 자동화는 시간을 줄였지만 긴급 장애를 놓친 이력이 있습니다.',
    '긴급 경로는 사람이 검토',
    '평균 시간으로 전체 도입',
    '긴급 건 누락과 복구 시간을 별도 기준으로 삼고 검증된 업무만 제한적으로 엽니다.',
    '평균 절약 시간이 긴급 오류의 영향을 가릴 수 있습니다.',
  ],
}

const transfer: Record<Id, Case> = {
  sequence: [
    '신규 계약 메모 5개 중 마지막 한 개만 해외 고객 사례입니다. 배치 크기 2로 두 번 갱신했습니다.',
    '남은 사례까지 처리 후 평가',
    '앞 네 건의 손실만 보고 종료',
    '끝 묶음을 포함하고 고객군별로 실제 처리한 ID를 대조합니다.',
    '드문 유형이 빠져도 평균 손실만 보면 알기 어렵습니다.',
  ],
  generate: [
    '변경 기록은 파싱됐지만 제목 세 개가 모두 “업데이트”입니다.',
    '제목만 다시 요청',
    '같은 JSON까지 다시 생성',
    '검증된 본문을 고정한 채 제목의 중복과 사실 여부만 다시 봅니다.',
    '완성된 결과를 다시 만들면 불필요한 비용과 새 형식 오류가 생길 수 있습니다.',
  ],
  chat: [
    '메일에 첨부된 계정 삭제 승인서는 기한이 지났습니다.',
    '최신 승인 확인 전 실행 금지',
    '예전 승인서로 처리',
    '요청자와 대상 계정, 허용 범위와 만료 시각을 확인하고 미확인 건은 인계합니다.',
    '과거 승인은 새 요청을 실행할 권한을 보장하지 않습니다.',
  ],
  spec: [
    '감사 보고서에서 10개 인용 중 2개가 다른 티켓을 가리킵니다.',
    '오류 두 건 격리 후 원문 대조',
    '형식 통과로 전체 전달',
    '인용이 틀린 건만 다시 확인하고 확인되지 않은 근거는 보고서에서 구분합니다.',
    '형식 검사만으로 실제 티켓과의 일치를 보장할 수 없습니다.',
  ],
  cache: [
    '팀별 요청 세 건 모두 첫 토큰이 다릅니다. 이 환경은 앞부분만 캐시합니다.',
    '쓰기를 끈 기록과 비교',
    '캐시 유지 시간을 늘리기',
    '적중이 전혀 없으면 쓰기 비용만 늘어납니다. 공통 부분이 있는지 먼저 확인합니다.',
    '만료되기 전에도 입력이 다르면 읽기 이득이 없습니다.',
  ],
  rag: [
    '담당자가 이동한 뒤 기존 요약에 이전 팀 전용 문서의 문장이 남았습니다.',
    '새 권한으로 요약 재구성',
    '링크만 지우고 문장 유지',
    '원문 인용과 파생 요약까지 현재 권한으로 대조하고 확인할 수 없는 부분은 제외합니다.',
    '링크를 숨겨도 제한된 내용은 남아 있습니다.',
  ],
  serve: [
    '시험 배포에서 신규 고객 2명 중 1명만 오환불을 겪었습니다. 지연은 목표 이내입니다.',
    '확대 중단 후 영향 건 확인',
    '지연 목표 달성으로 확대',
    '고객군별 실패 ID와 직전 정상 버전을 기록하고 이미 처리된 환불은 별도로 확인합니다.',
    '응답 속도 개선은 실제 잘못 처리한 금액을 복구하지 않습니다.',
  ],
  tools: [
    '운영팀은 오류 경로별 횟수만 필요합니다. 쿼리 문자열에는 개인 식별값이 섞여 있습니다.',
    '식별값 제거 후 로컬 집계',
    '전체 URL을 보내 요약',
    '경로만 묶고 그룹 합계와 입력 행 수를 맞춘 뒤 모델 없이 작업을 마칩니다.',
    '고객별 값이 경로 집계를 분산시키고 민감한 원문까지 전달됩니다.',
  ],
  harness: [
    '정리 작업 중 검증기가 멈췄습니다. 변경 10건 중 6건은 완료가 확인됐습니다.',
    '미확인 4건부터 원장 대조',
    '열 건을 일괄 재요청',
    '이미 적용됐지만 기록만 빠진 변경이 있는지 확인한 뒤 미처리 건만 실행합니다.',
    '완료된 항목까지 중복 실행할 수 있습니다.',
  ],
  deploy: [
    '장애 분류 10건에서 긴급 누락 1건이 있었습니다. 추가 검토 시간을 포함하면 수동 처리보다 느립니다.',
    '수동 유지 후 누락 원인 조사',
    '기본 검토 시간만 보고 확대',
    '긴급 누락을 먼저 제거하고 재검토와 복구까지 포함한 시간으로 재평가합니다.',
    '필수 검토를 제외한 시간으로는 운영 비용과 실패 위험을 판단할 수 없습니다.',
  ],
}

export function workshopNote(step: WorkshopStep, s: RecordState = {}) {
  const { lab, phase, trial, experiment: exp, i } = step
  const title = lab.label + ' · ' + phase + '의 업무 판단'
  if (i === 0)
    return {
      title,
      apply: lab.field,
      example: first[lab.id],
      check: '시작 전에 성공 조건과 절대 허용할 수 없는 오류를 따로 적으세요. ' + lab.limit,
    }
  if (i === 4) {
    const variation = variations[lab.id]
    const selected = s.transfer
    const decision =
      selected === undefined
        ? '본문에서 비교할 두 방식 · ' + lab.transfer[1] + ' / ' + lab.transfer[2]
        : '본문에서 선택한 방식 · ' + lab.transfer[1 + selected] + '\n' + lab.transfer[3 + selected]
    return {
      title,
      apply: decision,
      example: transfer[lab.id],
      check:
        (s.variation === undefined
          ? '판단을 다시 검토할 조건 · ' + variation.question
          : variation.options[s.variation] + ' · ' + variation.explain(s.variation)) +
        '\n아래 비교는 본문과 별도의 업무 묶음입니다.',
    }
  }
  const [name, , , , failure, success] = trial
  if (i === 2) {
    const config = configuration(lab.id, s)
    const run = exp.run(config)
    const current = run.frames[Math.min(s.cursor ?? 0, run.frames.length - 1)]
    const record = [
      lab.choices[config.method],
      exp.patch[Number(config.fixed)],
      exp.input[config.variant],
      exp.setting[config.setting],
    ].join(' · ')
    const [candidate, hold, unsafe, risk] = response[lab.id]
    const example: Case = [record + '\n' + run.summary, run.pass ? candidate : hold, unsafe, run.reason, risk]
    return {
      title,
      apply: exp.field,
      example,
      check:
        current.label +
        ' · ' +
        current.detail +
        ' 전체 결과와 이 행을 함께 확인하세요. 수치는 실제 측정값이 아닌 실습용 가정입니다.',
    }
  }
  const selected = lab.trials.indexOf(trial)
  const example = featureCases[name]
  if (i === 1) {
    const changed = !!s.edits?.[selected]
    return {
      title,
      apply:
        name +
        ' · ' +
        (changed ? '변경 코드' : '기준 코드') +
        '에서 확인한 동작\n' +
        (changed ? success : failure),
      example,
      check:
        '같은 입력에서 ' +
        (changed ? '기준 코드' : '변경 코드') +
        '로 비교할 항목 · ' +
        (changed ? failure : success) +
        '. 원본과 기대값을 보관해 같은 오류가 다시 생기는지 확인하세요.',
    }
  }
  const version = s.usage?.[selected]
  const chosen =
    version === undefined ? '운영 버전 미선택' : version ? '변경 방식 · ' + success : '기존 방식 · ' + failure
  return {
    title,
    apply: name + ' · ' + chosen,
    example: rollout[lab.id],
    check:
      s.retry === undefined
        ? '같은 업무에서 두 방식을 재생하고 오류가 남는 입력을 따로 기록하세요.'
        : '본문 재도전 · ' +
          lab.choices[s.retry] +
          '\n' +
          lab.versions[0] +
          ' → ' +
          lab.runs[s.retry][3] +
          '\n' +
          lab.versions[1] +
          ' → ' +
          lab.runs[s.retry + 2][3] +
          '\n개별 기능의 효과는 업무 전체의 버전 비교와 구분하세요.',
  }
}
