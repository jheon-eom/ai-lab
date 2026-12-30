export const parts = [
  {
    title: 'LLM은 어떻게 일을 하는가',
    chapters: [
      {
        id: 'request',
        number: '01',
        question: 'Claude에게 요청하면 무슨 일이 일어날까?',
        principles: '입력 조립, 토큰화, 생성, 도구 결과 재입력',
        keywords: 'token 도구 호출 claude',
        task: '코드 설명과 저장소 조사 요청의 호출 기록을 따라가며 추가 비용이 생긴 지점을 찾는다.',
        insight:
          '답변 길이가 같아도 파일을 검색했다면 검색 결과를 읽는 호출이 더 생긴다. 요청부터 검증까지 호출 기록을 따라가 보자.',
      },
      {
        id: 'sampling',
        number: '02',
        question: '같은 질문에 왜 답이 달라질까?',
        principles: '로짓, Softmax, 샘플링',
        keywords: '확률 temperature 샘플링',
        task: '같은 입력의 여러 출력과 조건을 명확히 한 출력을 비교해 재시도와 요청 수정 중 고른다.',
        insight:
          '여러 답이 허용되는 아이디어 작업은 다시 생성해 볼 만하다. 필수 조건이 빠진 요청이라면 조건부터 보충한다.',
      },
      {
        id: 'attention',
        number: '03',
        question: 'LLM은 문맥을 어떻게 이해할까?',
        principles: '임베딩, Attention, Transformer',
        keywords: '어텐션 임베딩 문맥',
        task: '같은 이름의 함수 두 개에 호출 위치와 무관한 파일을 각각 추가해 어떤 근거가 필요한지 찾는다.',
        insight:
          '이름이 같은 두 함수 중 하나를 고르려면 호출 위치와 인자를 함께 보여준다. 주변 파일을 더 넣기 전에 두 후보를 구분할 단서를 찾는다.',
      },
      {
        id: 'grounding',
        number: '04',
        question: '왜 그럴듯한 거짓말을 할까?',
        principles: '다음 토큰 예측, 학습 지식과 외부 근거',
        keywords: '환각 hallucination',
        task: '존재하지 않는 API를 제안한 답을 문서·테스트로 확인하고 검색, 보류, 사람 확인 중 고른다.',
        insight:
          '낯선 API를 제안받았다면 설치된 버전의 문서와 최소 실행 예제로 확인한다. 확인하지 못한 호출은 적용을 보류한다.',
      },
    ],
  },
  {
    title: '좋은 결과물을 만드는 프롬프트',
    chapters: [
      {
        id: 'prompt',
        number: '05',
        question: '좋은 프롬프트는 무엇을 담을까?',
        principles: '조건부 생성, 목표와 완료 조건',
        keywords: 'prompt 지시문',
        task: '결제 모듈 리팩터링 요청에 공개 API 보존과 회귀 테스트 조건을 추가해 변경 범위를 비교한다.',
        insight:
          '리팩터링을 요청할 때 바꿀 범위와 지킬 계약을 나눈다. 기존 고객이 쓰는 응답 형식은 회귀 테스트로 확인한다.',
      },
      {
        id: 'examples',
        number: '06',
        question: '예시를 주면 언제 좋아질까?',
        principles: '문맥 내 학습, 소수 예시',
        keywords: 'few-shot 예시',
        task: '분류 예시가 없을 때, 편향될 때, 경계 사례를 포함할 때의 오분류를 비교한다.',
        insight:
          '정상 사례만 반복하기보다 두 분류가 헷갈리는 경계 사례를 넣어 본다. 효과는 예시에 없던 입력으로 확인한다.',
      },
      {
        id: 'constraints',
        number: '07',
        question: '어디까지 자세히 설명할까?',
        principles: '정보 밀도, 모호성, 지시 충돌',
        keywords: 'prompt 프롬프트',
        task: '서로 충돌하는 스타일 규칙을 제거하고 꼭 필요한 제약만 남겨 준수 여부를 본다.',
        insight:
          '두 규칙을 동시에 지킬 수 없다면 우선순위를 정한다. 규칙을 더 쓰기 전에 충돌을 일으킨 한 줄을 찾는다.',
      },
      {
        id: 'planning',
        number: '08',
        question: '복잡한 업무를 어떻게 요청할까?',
        principles: '문제 분해, 계획, 중간 피드백',
        keywords: 'plan 계획',
        task: '단일 파일 수정과 여러 서비스 변경에서 일괄 요청과 단계별 요청의 재작업을 비교한다.',
        insight:
          '중간 판단이 틀리면 뒤의 작업을 버려야 하는 곳에서 단계를 나눈다. 작고 되돌리기 쉬운 변경은 한 번에 검증할 수 있다.',
      },
    ],
  },
  {
    title: '컨텍스트 엔지니어링',
    chapters: [
      {
        id: 'window',
        number: '09',
        question: '컨텍스트에는 무엇이 들어갈까?',
        principles: '시스템 지시, 대화, 도구 결과, 출력 여유',
        keywords: 'context /context',
        task: '긴 로그가 쌓이는 호출 기록을 따라가며 어떤 정보를 줄일지 정한다.',
        insight: '짧게 대화했어도 도구가 긴 로그를 돌려주면 입력이 커진다. 원문이 필요한 구간을 먼저 좁힌다.',
      },
      {
        id: 'interference',
        number: '10',
        question: '대화가 길어지면 왜 놓칠까?',
        principles: '정보 간섭, 위치 효과, 검색 실패',
        keywords: '긴 문맥 context',
        task: '요구사항 위치와 무관한 문서량을 따로 바꿔 대화 유지와 작업 분리를 비교한다.',
        insight:
          '같은 요구사항을 두고 무관한 기록만 덜어 낸 뒤 다시 비교한다. 핵심 조건이 여전히 빠지면 원문 위치와 표현도 살핀다.',
      },
      {
        id: 'compact',
        number: '11',
        question: 'Compact와 Clear는 언제 쓸까?',
        principles: '요약 손실, 대화 초기화, 인수인계',
        keywords: '압축 초기화 클리어 /compact /clear',
        task: '같은 장애 조사와 무관한 새 기능 작업에서 유지·압축·인수인계 후 초기화를 비교한다.',
        insight:
          '조사를 이어간다면 재현 입력과 미해결 가설을 남겨 압축한다. 별개 작업이라면 필요한 규칙만 확인하고 새 대화에서 시작한다.',
      },
      {
        id: 'memory',
        number: '12',
        question: 'AI에게 무엇을 기억시킬까?',
        principles: 'CLAUDE.md, 자동 메모리, 저장과 재주입',
        keywords: '메모리 memory CLAUDE.md',
        task: '프로젝트 규약과 일회성 디버깅 가설의 보존 위치를 정하고 오래된 기억의 영향을 확인한다.',
        insight:
          '반복해서 쓰는 빌드 명령과 오늘만 유효한 장애 가설은 수명이 다르다. 다음 작업에도 유효한지 확인한 뒤 저장한다.',
      },
    ],
  },
  {
    title: '토큰과 비용 최적화',
    chapters: [
      {
        id: 'tokens',
        number: '13',
        question: '토큰은 어디에서 소비될까?',
        principles: '입력·출력·추론·도구 호출별 집계',
        keywords: '토큰 비용 token',
        task: '짧은 답 뒤에 숨은 반복 검색과 긴 출력의 비용을 나눠 줄일 항목을 고른다.',
        insight:
          '최종 답변이 짧아도 검색을 반복하면 같은 문서를 여러 번 읽을 수 있다. 재시도까지 포함한 완료 건당 사용량으로 비교한다.',
      },
      {
        id: 'cache',
        number: '14',
        question: 'KV Cache와 Prompt Caching은 어떻게 다를까?',
        principles: '생성 중 연산 재사용과 요청 간 공통 접두사',
        keywords: '캐싱 캐시 caching',
        task: '한 번의 긴 생성과 같은 가이드를 쓰는 여러 요청에서 재사용 범위를 표시한다.',
        insight:
          '한 응답을 생성하면서 재사용하는 계산과 여러 요청의 공통 앞부분을 재사용하는 경우를 구분한다. 캐시가 적중해도 문맥 공간은 따로 확인한다.',
      },
      {
        id: 'prefix',
        number: '15',
        question: '캐시는 왜 깨질까?',
        principles: '접두사 변경, 수명, 쓰기·읽기 단가',
        keywords: '캐싱 cache ttl',
        task: '가변 날짜의 위치와 요청 간격을 각각 바꿔 캐시 쓰기 비용을 회수하는 조건을 계산한다.',
        insight:
          '반복 요청에서 자주 바뀌는 값을 뒷부분으로 옮겨 본다. 다시 읽기 전에 캐시가 만료되면 쓰기 비용을 회수하기 어렵다.',
      },
      {
        id: 'code-mode',
        number: '16',
        question: 'Code Mode는 언제 유리할까?',
        principles: '코드 실행, 필터링, 도구 호출 왕복',
        keywords: '코드 모드 programmatic tool calling',
        task: '로그 전체 전달과 코드 집계를 비교하고 원문 해석이 필요한 예외를 찾는다.',
        insight:
          '오류 건수는 코드로 집계하고 의미 판단이 필요한 사례만 모델에 전달한다. 필터가 드문 오류를 지우지 않았는지 원문 표본을 확인한다.',
      },
    ],
  },
  {
    title: '모델과 추론 능력',
    chapters: [
      {
        id: 'models',
        number: '17',
        question: '모델마다 왜 능력이 다를까?',
        principles: '구조, 규모, 데이터와 사전 학습',
        keywords: 'model 모델',
        task: '동일한 번역·버그 과제로 모델별 차이를 평가하고 비공개 학습 원인은 미확인으로 남긴다.',
        insight:
          '내 업무의 입력과 통과 기준을 고정하고 모델을 비교한다. 점수 차이만으로 공개되지 않은 학습 데이터를 추정하기는 어렵다.',
      },
      {
        id: 'training',
        number: '18',
        question: '모델은 어떻게 지시를 따르게 될까?',
        principles: '미세 조정, 선호 학습, 강화학습',
        keywords: '학습 fine tuning',
        task: '형식은 맞지만 계산이 틀린 답을 사용해 지시 준수와 문제 해결을 따로 채점한다.',
        insight: '요청한 JSON 형식이 맞아도 금액 계산은 틀릴 수 있다. 형식 검사와 정답 검사를 분리한다.',
      },
      {
        id: 'effort',
        number: '19',
        question: 'Effort를 높이면 항상 좋아질까?',
        principles: '추론 시 연산량, 탐색과 토큰 사용',
        keywords: '에포트 추론 reasoning',
        task: '같은 모델로 단순 설명과 복잡한 장애 추적을 반복해 추가 시간 대비 성공률 변화를 본다.',
        insight:
          '근거가 충분한데 여러 단계의 추론에서 실패하면 같은 모델의 effort를 바꿔 본다. 파일 자체가 빠졌다면 먼저 파일을 제공한다.',
      },
      {
        id: 'routing',
        number: '20',
        question: '업무별로 어떤 모델을 선택할까?',
        principles: '평가, 재시도, 모델 라우팅',
        keywords: '모델 선택 routing',
        task: '처음부터 강한 모델을 쓸 때와 실패 시 전환할 때의 완료 건당 비용과 지연을 비교한다.',
        insight:
          '실패를 저렴하게 감지할 수 있으면 단계별 전환을 시험한다. 오류를 발견하기 어려운 업무는 첫 시도의 품질과 검증 비용이 중요하다.',
      },
    ],
  },
  {
    title: '에이전트 엔지니어링',
    chapters: [
      {
        id: 'agent',
        number: '21',
        question: '에이전트는 어떻게 일할까?',
        principles: '관찰, 도구 호출, 상태 갱신, 종료',
        keywords: 'agent loop 에이전트',
        task: '코드 설명과 실제 수정에서 한 번의 응답과 도구 사용이 필요한 경계를 찾는다.',
        insight:
          '설명에 필요한 정보가 이미 있다면 한 번의 응답으로 충분할 수 있다. 실제 수정에는 파일 상태와 테스트 결과를 다시 확인하는 단계가 필요하다.',
      },
      {
        id: 'tools',
        number: '22',
        question: '도구를 많이 연결하면 좋을까?',
        principles: '도구 정의, 인자 스키마, 선택 오류, 노출 범위',
        keywords: 'tool 도구 스키마',
        task: '유사한 도구가 여러 개일 때 선택 오류와 입력량을 보고 노출 범위를 정한다.',
        insight:
          '설명이 겹치는 도구 사이에서 오선택이 생기면 역할을 구분한다. 드물게 쓰는 도구는 필요할 때 불러오는 비용도 비교한다.',
      },
      {
        id: 'delegation',
        number: '23',
        question: '서브 에이전트는 언제 효율적일까?',
        principles: '컨텍스트 격리, 위임 비용, 요약',
        keywords: '서브에이전트 subagent 위임 토큰',
        task: '장애 조사와 작은 UI 수정에서 직접 수행과 위임을 고른다.',
        insight:
          '독립적인 대량 조사는 요약만 받아 메인 대화를 가볍게 할 수 있다. 같은 원문을 계속 대조해야 한다면 위임과 재확인 비용이 커진다.',
      },
      {
        id: 'parallel',
        number: '24',
        question: '여러 에이전트가 어떻게 협업할까?',
        principles: '의존성, 병렬화, 충돌과 병합',
        keywords: '멀티 에이전트 병렬',
        task: '독립 파일과 공유 파일 변경을 구분해 단일 작업·스크립트·위임·병렬 협업 중 고른다.',
        insight:
          '독립 파일은 병렬로 바꾸기 쉽다. 공통 타입을 함께 고쳐야 한다면 먼저 변경 순서와 병합 담당을 정한다.',
      },
      {
        id: 'skills',
        number: '25',
        question: '스킬은 언제, 어떻게 불러올까?',
        principles: 'SKILL.md, description, 점진적 정보 공개, 스크립트',
        keywords: 'skills engineering 스킬 설계 progressive disclosure impeccable reference scripts',
        task: '코드 리뷰 절차를 CLAUDE.md에 둘 때와 스킬·참고 문서·스크립트로 나눌 때의 입력량과 누락을 비교한다.',
        insight:
          '모든 작업에 필요한 규칙은 짧게 남기고 리뷰할 때만 필요한 절차를 스킬로 분리해 본다. 설명이 모호해 엉뚱한 스킬이 선택되거나 필수 검사가 빠지는지도 확인한다.',
      },
      {
        id: 'mcp',
        number: '26',
        question: 'MCP로 외부 도구를 어떻게 호출할까?',
        principles: '호스트·클라이언트·서버, tools/list, tools/call, Tool Search',
        keywords:
          'MCP Architecture Model Context Protocol 엠씨피 Host Client Server 도구 검색 지연 로딩 Code Mode',
        task: '같은 이슈를 MCP 직접 호출, 도구 검색 후 호출, CLI, 코드 모드로 집계하며 입력량과 누락을 비교한다.',
        insight:
          '도구 설명을 읽는 비용과 결과를 읽는 비용을 나눠 본다. 도구가 많으면 필요한 정의만 찾고, 결과가 크면 코드로 먼저 집계한 뒤 예외가 빠지지 않았는지 원문과 대조한다.',
      },
    ],
  },
  {
    title: '루프와 하네스 엔지니어링',
    chapters: [
      {
        id: 'loop',
        number: '27',
        question: '언제 반복 실행을 맡길까?',
        principles: '상태 관찰, 일정, 목표, 종료 조건',
        keywords: '루프 엔지니어링 /loop /goal',
        task: 'CI 상태 확인과 테스트 통과 작업에 /loop, /goal, 일반 스크립트를 비교하고 중단 조건을 쓴다.',
        insight:
          '상태를 주기적으로 확인하는 일과 목표를 달성할 때까지 수정하는 일은 종료 조건이 다르다. 진전이 없을 때 멈출 기준도 정한다.',
      },
      {
        id: 'feedback',
        number: '28',
        question: 'AI가 스스로 검증할 수 있을까?',
        principles: '평가기, 테스트, 피드백 루프',
        keywords: '평가 검증 test',
        task: '자기 평가와 독립 테스트를 비교하고 같은 오류가 반복될 때 인계 기준을 정한다.',
        insight:
          '수정에 사용한 예제만 통과하면 같은 가정을 반복했을 수 있다. 별도 입력과 독립적인 검사로 결과를 확인한다.',
      },
      {
        id: 'guardrails',
        number: '29',
        question: '어떤 통제를 어디에 둘까?',
        principles: '지침, Hooks, 권한과 실행 환경',
        keywords: '가드레일 하네스 hooks 권한',
        task: '코드 스타일과 배포 승인을 구분해 안내·자동 검증·강제 차단을 배치한다.',
        insight:
          '코드 스타일은 지침으로 안내할 수 있다. 승인 없이 실행해서는 안 되는 작업은 권한과 실행 단계에서 차단한다.',
      },
      {
        id: 'harness',
        number: '30',
        question: '하네스는 얼마나 두꺼워야 할까?',
        principles: '지시 간섭, 오래된 메모리, 검증 비용',
        keywords: '하네스 harness 메모리',
        task: '안전 경계를 고정하고 중복 규칙과 검증 빈도를 하나씩 바꿔 모델별 유지·삭제·이동을 판단한다.',
        insight:
          '권한 경계를 유지하면서 중복 지침만 덜어 낸다. 같은 검증 과제에서 누락이 늘면 어떤 규칙이 필요했는지 다시 확인한다.',
      },
      {
        id: 'agent-environment',
        number: '31',
        question: '에이전트 작업 환경에 어떤 기술을 조합할까?',
        principles: 'CLAUDE.md, 메모리, Skills, MCP, Hooks, 서브 에이전트, 코드 모드, 루프',
        keywords:
          'Agent Environment Design 에이전트 환경 설계 스킬 하네스 메모리 memory subagent code mode loop',
        task: '릴리스 점검에서 공통 규칙, 업무 절차, 외부 조회와 승인 경계를 나누고 불필요한 자동화를 덜어 낸다.',
        insight:
          '반복되는 리뷰 절차는 스킬로 정리하고 외부 이슈는 읽기 전용 도구로 확인한다. 배포 승인 권한을 고정한 채 위임과 반복 확인을 하나씩 빼 보며 비용과 누락이 어떻게 달라지는지 본다.',
      },
    ],
  },
  {
    title: '나만의 AI 워크플로 설계',
    chapters: [
      {
        id: 'analysis',
        number: '32',
        question: '대규모 코드베이스 분석',
        principles: '탐색 범위, 위임, 요약, 출처',
        keywords: '코드베이스 분석',
        task: '원인 보고서와 근거 파일을 남기고 다른 사람이 원인 경로를 재현한다.',
        insight:
          '조사 보고서에 파일 위치와 재현 순서를 남긴다. 원문을 처음 보는 동료도 같은 결론에 도달할 수 있어야 한다.',
      },
      {
        id: 'feature',
        number: '33',
        question: '신규 기능 개발',
        principles: '명세, 계획, 구현, 회귀 검증',
        keywords: '기능 개발',
        task: '변경 계획과 완료 조건을 작성하고 요구사항 변경에 따른 재작업을 비교한다.',
        insight:
          '기능이 바뀌어도 유지할 조건을 먼저 테스트로 남긴다. 요구가 달라졌을 때 어느 단계부터 다시 해야 하는지 확인한다.',
      },
      {
        id: 'automation',
        number: '34',
        question: '반복 업무 자동화',
        principles: '코드, 도구, 루프, 캐시',
        keywords: '자동화',
        task: '반복 처리 절차에 비용 상한과 중단·복구 조건을 넣고 실패 입력을 시험한다.',
        insight:
          '반복 가능한 변환과 예외 판단을 분리한다. 중간에 멈췄을 때 이미 처리한 항목을 중복 실행하지 않도록 복구 지점을 기록한다.',
      },
      {
        id: 'workflow',
        number: '35',
        question: '개인 AI 개발 환경 구축',
        principles: '모델·effort, 스킬·도구 구성, 메모리, 하네스와 평가',
        keywords: '워크플로 최종 프로젝트',
        task: '내 업무의 기본 전략과 전환 조건을 작성하고 낯선 업무에서 채택·수정·폐기를 결정한다.',
        insight:
          '기본 모델과 도구를 고른 이유, 실패 신호, 사람에게 넘길 조건을 한 장에 적는다. 낯선 업무에서 그 기준이 통하는지 시험한다.',
      },
    ],
  },
]

export const chapters = parts.flatMap((part, index) =>
  part.chapters.map((chapter) => ({ ...chapter, part: index + 1, title: part.title })),
)
export type Chapter = (typeof chapters)[number]
