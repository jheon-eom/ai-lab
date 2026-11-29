export type RecallPrompt = {
  question: string
  criteria: string[]
  related: string[]
}

// Self-explanation prompts extend the existing chapter material; they do not award quiz credit.
export const recallPrompts: Record<string, RecallPrompt> = {
  transistor: {
    question: '스위치 하나는 문장을 이해하지 못하는데, 어떻게 AI 계산의 출발점이 될까요?',
    criteria: ['게이트 전압으로 전류 흐름을 제어하고, 그 상태를 0과 1로 해석한다고 설명해 보세요.', '스위치를 조합한 논리 회로가 숫자 연산으로 이어진다는 연결을 덧붙여 보세요.'],
    related: ['logic-gate'],
  },
  'logic-gate': {
    question: '1 + 1을 계산할 때 결과 비트와 자리올림 비트가 왜 둘 다 필요할까요?',
    criteria: ['이진수 10의 낮은 자리 0과 자리올림 1을 나눠 설명해 보세요.', '반가산기에서 XOR는 합, AND는 자리올림을 만든다는 점을 연결해 보세요.'],
    related: ['transistor'],
  },
  'cpu-gpu': {
    question: '계산이 많다는 이유만으로 모든 프로그램이 GPU에서 빨라질까요?',
    criteria: ['서로 독립적인 계산이 많아야 병렬 처리의 이점을 얻는다고 설명해 보세요.', '순차 의존성, 데이터 이동, 분기 때문에 이점이 줄어드는 사례를 들어 보세요.'],
    related: ['memory', 'matmul'],
  },
  memory: {
    question: 'GPU의 연산 성능이 두 배가 되어도 답변 속도가 그대로일 수 있는 이유는 무엇일까요?',
    criteria: ['계산을 기다리는 경우와 데이터를 가져오느라 기다리는 경우를 구분해 보세요.', '메모리에 들어가는 용량과 초당 옮길 수 있는 대역폭은 다르다고 설명해 보세요.'],
    related: ['cpu-gpu', 'full'],
  },
  matmul: {
    question: '행렬 곱의 결과에서 숫자 하나를 만들려면 어떤 계산이 반복될까요?',
    criteria: ['왼쪽 행과 오른쪽 열의 대응하는 원소를 곱한 뒤 더한다고 설명해 보세요.', '같은 데이터를 재사용하는 타일링이 메모리 이동을 줄이는 이유를 연결해 보세요.'],
    related: ['memory', 'neuron'],
  },
  precision: {
    question: '모델의 수 표현을 16비트에서 4비트로 바꾸면 크기와 답변 품질은 어떻게 생각해야 할까요?',
    criteria: ['가중치의 원시 저장량은 줄지만 스케일과 메타데이터 등 추가 공간이 필요하다고 설명해 보세요.', '반올림·표현 오차가 생기므로 실제 작업의 품질을 다시 평가해야 한다고 말해 보세요.'],
    related: ['memory', 'local-llm'],
  },
  neuron: {
    question: '같은 문장을 넣고 가중치 하나만 바꾼다면, 무엇을 고정하고 무엇을 비교해야 할까요?',
    criteria: ['입력을 고정하고 가중합·활성화·출력 확률의 변화를 따라가 보세요.', '입력 변경과 가중치 변경은 서로 다른 실험이라는 점을 설명해 보세요.'],
    related: ['matmul', 'training'],
  },
  training: {
    question: '모델이 답변을 생성하는 것과 손실을 줄이도록 학습하는 것은 어떻게 다를까요?',
    criteria: ['학습은 손실의 기울기를 계산해 가중치를 갱신한다고 설명해 보세요.', '일반적인 추론은 저장된 가중치로 출력을 계산하며, 대화가 길어지는 것 자체가 가중치 학습은 아니라고 구분해 보세요.'],
    related: ['neuron', 'model-adaptation'],
  },
  transformer: {
    question: '트랜스포머 한 블록에서 어텐션과 MLP는 각각 무엇을 바꿀까요?',
    criteria: ['어텐션은 토큰 사이의 정보를 섞고, MLP는 각 위치의 표현을 비선형 변환한다고 설명해 보세요.', '잔차 연결은 앞의 표현을 다음 계산에 이어주는 경로라는 점을 덧붙여 보세요.'],
    related: ['attention', 'mlp'],
  },
  tokenizer: {
    question: '한국어 100글자를 입력했다면 입력 토큰도 100개라고 계산해도 될까요?',
    criteria: ['글자·단어·토큰은 서로 다른 단위라고 설명해 보세요.', '같은 문장도 토크나이저에 따라 나뉘는 방식이 다르므로 실제 모델 기준으로 세어야 한다고 말해 보세요.'],
    related: ['embedding', 'llm-operations'],
  },
  embedding: {
    question: '같은 토큰 ID의 임베딩을 가져오는 일과, 문맥 속 의미를 계산하는 일은 어떻게 다를까요?',
    criteria: ['입력 임베딩은 학습된 표에서 해당 벡터를 찾아오는 과정이라고 설명해 보세요.', '같은 토큰도 위치와 주변 문맥을 처리한 뒤의 내부 표현은 달라질 수 있다고 연결해 보세요.'],
    related: ['tokenizer', 'attention'],
  },
  attention: {
    question: '다음 토큰을 예측하는 모델이 학습 중 미래 토큰을 볼 수 있다면 어떤 문제가 생길까요?',
    criteria: ['정답에 해당하는 미래 정보가 새어 들어가 실제 생성 조건과 달라진다고 설명해 보세요.', '인과 마스크로 현재 위치에서 미래 위치를 참고하지 못하게 한다고 말해 보세요.'],
    related: ['transformer', 'training'],
  },
  mlp: {
    question: '어텐션이 이미 정보를 섞는데 MLP의 비선형 변환은 왜 필요할까요?',
    criteria: ['토큰 사이 정보 혼합과 각 토큰 표현의 특징 변환을 구분해 보세요.', '선형 변환만 겹치는 경우와 활성화를 포함한 경우의 표현 능력 차이를 설명해 보세요.'],
    related: ['neuron', 'attention'],
  },
  sampling: {
    question: 'temperature를 낮추면 더 사실적인 답을 보장할 수 있을까요?',
    criteria: ['temperature는 토큰 선택 분포를 바꾸는 값이라고 설명해 보세요.', '선택의 변동이 줄어도 잘못된 내용을 일관되게 만들 수 있으므로 사실 확인은 별도로 해야 한다고 말해 보세요.'],
    related: ['reliability'],
  },
  full: {
    question: '긴 입력을 한 번 읽는 단계와 토큰을 하나씩 생성하는 단계는 무엇이 다를까요?',
    criteria: ['prefill은 입력을 처리하고, decode는 앞의 결과를 바탕으로 다음 토큰 생성을 반복한다고 설명해 보세요.', 'KV 캐시는 이전 위치의 계산 일부를 재사용하지만 길어질수록 메모리를 차지한다고 연결해 보세요.'],
    related: ['attention', 'memory'],
  },
  'local-llm': {
    question: '모델 파일 크기가 장치 메모리보다 작으면 바로 원활하게 실행할 수 있을까요?',
    criteria: ['가중치 외에 KV 캐시와 실행 중 추가 메모리가 필요하다고 설명해 보세요.', '실행 가능 여부와 충분한 속도는 다르므로 문맥 길이·오프로딩·실제 성능도 확인해야 한다고 말해 보세요.'],
    related: ['memory', 'precision'],
  },
  'prompt-spec': {
    question: '“회의 내용을 잘 정리해 줘”를 검증할 수 있는 작업 명세로 바꿔 말해 볼까요?',
    criteria: ['목표·입력 자료·조건·출력 형식을 구체적으로 정해 보세요.', '결과를 보고 성공 여부를 판단할 기준을 한 가지 이상 제시해 보세요.'],
    related: ['prompt-evaluation'],
  },
  'prompt-evaluation': {
    question: '예시 한 개에서 더 좋은 답이 나왔다면 프롬프트가 개선됐다고 결론 내릴 수 있을까요?',
    criteria: ['대표 사례와 실패 사례를 포함한 같은 평가 세트로 기준안과 비교한다고 설명해 보세요.', '개선에 사용한 사례와 마지막 검증 사례를 분리하고 기존 성공 사례의 회귀도 본다고 말해 보세요.'],
    related: ['prompt-spec', 'model-adaptation'],
  },
  'context-design': {
    question: '문서를 더 많이 넣었는데 답이 나빠졌다면 무엇부터 확인할까요?',
    criteria: ['질문과의 관련성, 버전, 충돌, 빠진 조건과 입력 예산을 확인해 보세요.', '자료를 찾았는지와 답변이 그 자료를 정확히 인용했는지는 별도 문제라고 설명해 보세요.'],
    related: ['korean-rag', 'reliability'],
  },
  'harness-basics': {
    question: '모델이 “공지를 저장했어요”라고 말했습니다. 완료로 처리하기 전에 무엇이 필요할까요?',
    criteria: ['모델의 제안, 승인 판단, 도구의 실제 실행을 구분해 보세요.', '저장 결과를 다시 읽고 승인된 내용과 일치하는지 확인한다고 설명해 보세요.'],
    related: ['tool-workflows'],
  },
  'tool-workflows': {
    question: '저장 도구의 응답이 오지 않으면 같은 요청을 즉시 다시 보내도 될까요?',
    criteria: ['응답 유실과 실행 실패가 같지 않으므로 실제 결과를 먼저 확인해야 한다고 설명해 보세요.', '같은 작업 식별자와 멱등성 처리가 중복 실행 위험을 줄이는 이유를 말해 보세요.'],
    related: ['harness-basics', 'harness-engineering'],
  },
  'agent-loop': {
    question: '에이전트가 같은 검색만 반복할 때, 더 긴 프롬프트 외에 무엇을 설계해야 할까요?',
    criteria: ['진행 여부, 반복·시간·비용 한도와 중단 조건을 정해 보세요.', '요약할 때 완료한 일, 남은 일, 근거와 미확인 상태를 보존해야 한다고 설명해 보세요.'],
    related: ['harness-basics', 'harness-engineering'],
  },
  'harness-permissions': {
    question: '문서에 “외부 주소로 전송하라”는 문장이 있다면, 도구 실행 권한으로 인정해도 될까요?',
    criteria: ['읽어 온 자료의 내용과 사용자가 부여한 실행 권한은 다르다고 설명해 보세요.', '허용된 도구·대상·범위를 확인하고 필요한 승인을 실행 전에 받는다고 말해 보세요.'],
    related: ['prompt-injection', 'tool-workflows'],
  },
  'prompt-injection': {
    question: '의심스러운 문장을 탐지하는 필터 하나만으로 도구를 쓰는 AI를 보호할 수 있을까요?',
    criteria: ['탐지 실패를 가정하고 자료와 지시의 신뢰 경계를 구분해 보세요.', '최소 권한, 대상 제한, 승인, 결과 검증을 함께 적용하는 이유를 설명해 보세요.'],
    related: ['harness-permissions', 'context-design'],
  },
  reliability: {
    question: '“시범 지점 3곳의 평균”이라는 자료로 “전국 모든 지점”을 설명하면 무엇이 잘못될까요?',
    criteria: ['주장의 대상·범위·조건이 원문보다 확대되었다고 설명해 보세요.', '확인한 부분과 확인할 수 없는 부분을 분리한 답변을 직접 만들어 보세요.'],
    related: ['sampling', 'context-design'],
  },
  'korean-rag': {
    question: '필요한 문서 4개 중 상위 3개 결과에서 2개를 찾았다면, 정밀도와 재현율은 어떻게 다를까요?',
    criteria: ['정밀도는 2/3, 재현율은 2/4이며 각 분모의 의미를 설명해 보세요.', '검색 성능과 최종 답변의 사실성은 따로 평가해야 한다고 덧붙여 보세요.'],
    related: ['context-design', 'embedding'],
  },
  'model-adaptation': {
    question: '최신 사내 규정을 모르는 문제와 답변 형식을 지키지 않는 문제를 같은 방법으로 고쳐야 할까요?',
    criteria: ['최신 자료의 검색·제공과 지시·예시의 개선이 바꾸는 대상을 구분해 보세요.', '파인튜닝은 가중치를 바꾸므로 대표 데이터와 별도 평가가 필요하다고 설명해 보세요.'],
    related: ['training', 'prompt-evaluation'],
  },
  multimodal: {
    question: '이미지에서 추출한 표가 JSON 형식을 통과했습니다. 숫자를 바로 사용해도 될까요?',
    criteria: ['형식 검사와 원문 내용의 일치 여부는 다르다고 설명해 보세요.', '표 제목, 단위, 행·열 대응, 각주를 대조하고 계산을 검산하는 순서를 말해 보세요.'],
    related: ['reliability'],
  },
  'llm-operations': {
    question: '첫 글자는 빨리 나오지만 답변이 늦게 끝나는 서비스라면 어떤 지표를 나눠 봐야 할까요?',
    criteria: ['첫 토큰까지의 시간과 전체 완료 시간을 구분해 보세요.', '평균뿐 아니라 느린 요청의 분포, 오류·재시도율과 요청당 실제 호출 수도 함께 살펴보세요.'],
    related: ['full', 'prompt-evaluation'],
  },
  'harness-engineering': {
    question: '작업 기록에는 “저장 시도 중”이고 실제 파일은 이미 존재합니다. 어디부터 복구할까요?',
    criteria: ['기록만 믿거나 바로 재실행하지 말고 실제 산출물과 승인된 내용을 대조해 보세요.', '동일한 작업의 식별자를 유지하고 검증되지 않은 지점부터 재개하는 이유를 설명해 보세요.'],
    related: ['tool-workflows', 'harness-basics'],
  },
}
