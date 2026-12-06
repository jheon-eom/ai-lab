import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterRef } from '../components/ChapterRef'
import { ChapterTerms } from '../components/ChapterTerms'
import { LabShortcut } from '../components/LabShortcut'
import { LearningObjectives } from '../components/LearningObjectives'
import { Quiz } from '../components/Quiz'
import { Term } from '../components/Term'
import { LocalSizingLab } from '../labs/local/LocalSizingLab'
import { PracticeFigure } from '../viz/PracticeFigures'

export function LocalLlmChapter() {
  return (
    <>
      <ChapterHeader
        eyebrow="14b · 통합"
        title="로컬 LLM 구축: 내 컴퓨터에서 직접 돌리기"
        lead="지금까지 본 계산은 데이터센터에서만 일어나는 일이 아닙니다. 공개된 가중치 파일과 실행 프로그램만 있으면 같은 계산을 내 컴퓨터에서 돌릴 수 있습니다. 무엇이 필요하고, 어떤 모델이 내 장치에 올라가며, 띄운 뒤 무엇을 확인해야 하는지를 앞 장들의 공식으로 정리합니다."
      />

      <LabShortcut anchor="local-sizing-lab" label="크기 계산 실습으로 바로가기" />

      <LearningObjectives
        items={[
          '로컬 실행에 필요한 네 조각(가중치 파일 · 양자화 수준 · 실행기 · 로컬 서버)이 각각 무슨 일을 하는지 설명한다.',
          '가중치 + KV 캐시 + 여유분으로 메모리 예산을 계산해, 모델이 내 장치에 올라가는지 판단한다.',
          'GPU에 일부만 올라갈 때 왜 느려지는지, 컨텍스트 길이 설정이 왜 중요한지 말한다.',
          '띄운 뒤 확인할 것(속도 · GPU 사용 여부 · 컨텍스트 설정 · 품질 · 네트워크 노출)을 나열한다.',
        ]}
      />

      <ChapterTerms ids={['open-weights', 'gguf', 'quantization', 'inference-runtime', 'gpu-offload']} />

      <section id="local-why" className="section">
        <h2>왜 로컬에서 돌리나, 그리고 무엇을 포기하나</h2>
        <p>
          API로 부르는 모델과 로컬에서 돌리는 모델은 하는 계산이 같습니다. 달라지는 것은 <b>그 계산이 어디서 일어나느냐</b>입니다.
          장소가 바뀌면 얻는 것과 잃는 것이 함께 바뀝니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div className="chip accent" style={{ marginBottom: 8 }}>얻는 것</div>
            <ul className="dim" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
              <li>입력이 내 장치 밖으로 나가지 않습니다.</li>
              <li>네트워크가 없어도 동작하고, 호출당 요금이 없습니다.</li>
              <li>온도·top-p·컨텍스트 길이 같은 설정을 전부 직접 만질 수 있습니다.</li>
              <li>모델과 버전이 내가 바꾸기 전까지 그대로라 실험을 재현하기 쉽습니다.</li>
            </ul>
          </div>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>포기하는 것</div>
            <ul className="dim" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
              <li>내 메모리에 올라가는 크기의 모델만 쓸 수 있습니다.</li>
              <li>속도가 내 장치의 메모리 대역폭에 묶입니다.</li>
              <li>설치·업데이트·설정 실수를 직접 책임집니다.</li>
              <li>모델마다 사용 조건(라이선스)이 달라 직접 확인해야 합니다.</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="local-parts" className="section">
        <h2>필요한 조각 네 개</h2>
        <LocalStackDiagram />
        <ol style={{ margin: '6px 0 8px', paddingLeft: 20, lineHeight: 1.75 }}>
          <li>
            <b>가중치 파일.</b> <Term id="open-weights">가중치가 공개된 모델</Term>을 내려받습니다.
            학습이 끝난 <Term id="weight">가중치</Term> 숫자들과 토크나이저, 구성값이 들어 있습니다.
            로컬 실행에서는 이것들을 파일 하나에 담은 <Term id="gguf">GGUF</Term> 형식을 자주 씁니다.
          </li>
          <li>
            <b>양자화 수준.</b> 같은 모델이 여러 <Term id="quantization">양자화</Term> 버전으로 올라와 있습니다.
            비트 수가 낮을수록 파일이 작고 빠르지만 가중치의 오차가 커집니다(<ChapterRef id="precision" />). 어느 것을 받을지가 곧 크기와 품질의 선택입니다.
          </li>
          <li>
            <b>실행기.</b> 파일을 읽어 실제로 행렬 곱을 돌리는 프로그램, 곧 <Term id="inference-runtime">추론 런타임</Term>입니다.
            토큰화, GPU로 층 올리기, <Term id="kv-cache">KV 캐시</Term> 관리, 샘플링이 전부 여기서 일어납니다.
            명령줄 도구도 있고 화면이 있는 앱도 있지만 안에서 하는 일은 같습니다.
          </li>
          <li>
            <b>로컬 서버.</b> 실행기는 보통 내 컴퓨터 안에서만 열리는 주소(127.0.0.1)로 HTTP 서버를 띄웁니다.
            널리 쓰이는 채팅 API와 같은 모양을 흉내 내는 경우가 많아, 기존 프로그램의 주소만 바꿔 붙일 수 있습니다.
          </li>
        </ol>
        <div className="callout">
          <b>대화 형식도 파일에 들어 있습니다.</b> 모델은 학습 때 본 형식(역할을 나누는 특수 토큰)으로 대화가 들어와야 제대로 답합니다.
          이 형식을 <Term id="chat-template">채팅 템플릿</Term>이라 하고, 실행기가 파일에서 읽어 자동으로 적용합니다.
          템플릿이 어긋나면 모델은 그대로인데 답이 갑자기 엉망이 됩니다.
        </div>
      </section>

      <section id="local-budget" className="section">
        <h2>내 장치에 올라가는가: 메모리 예산</h2>
        <p>
          파일 크기만 보고 "8 GB 메모리에 5 GB 파일이니 된다"고 판단하면 자주 틀립니다. 메모리에는 세 가지가 함께 올라갑니다.
        </p>
        <pre>{`필요한 메모리 ≈ 가중치 + KV 캐시 + 런타임 여유

가중치   = 파라미터 수 × 가중치당 비트 수 ÷ 8          ← 양자화가 줄이는 부분
KV 캐시  = 2 × 층 수 × KV 헤드 수 × 헤드 차원 × 컨텍스트 길이 × 2바이트
                                                     ← 컨텍스트 길이에 비례해 커지는 부분`}</pre>
        <p>
          가중치는 모델과 양자화를 고르면 정해지고, KV 캐시는 <b>컨텍스트 길이를 얼마로 잡느냐</b>에 따라 달라집니다.
          8B급 모델은 토큰 하나에 약 128 KiB가 들어(<ChapterRef id="attention" />의 KV 캐시 식), 컨텍스트를 8천 토큰으로 잡으면 1 GiB, 3만 2천으로 잡으면 4 GiB를 씁니다.
          양자화로 가중치를 4.5 GiB까지 줄여도, 컨텍스트를 길게 잡으면 KV 캐시가 그만큼을 다시 차지합니다.
        </p>
        <PracticeFigure id="memory-budget" />
        <div className="grid-2">
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>다 올라가지 않으면</div>
            <div className="dim" style={{ fontSize: 13 }}>
              전용 GPU가 있는 장치에서는 일부 층만 GPU에 올리고 나머지를 시스템 RAM에서 계산할 수 있습니다.
              이것이 <Term id="gpu-offload">GPU 오프로딩</Term>입니다. 동작은 하지만 토큰 하나를 만들 때마다 모든 층을 거치므로,
              속도는 느린 쪽에 끌려갑니다.
            </div>
          </div>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>속도는 대역폭이 정한다</div>
            <div className="dim" style={{ fontSize: 13 }}>
              <ChapterRef id="memory" />에서 본 대로, 토큰 하나를 만들 때마다 가중치 전체를 메모리에서 읽어야 합니다.
              그래서 속도의 상한은 <span className="mono">대역폭 ÷ 가중치 크기</span>입니다.
              양자화는 메모리만 아끼는 것이 아니라 읽을 양을 줄여 속도도 올립니다.
            </div>
          </div>
        </div>
        <p>
          <b>장치마다 메모리의 생김새가 다릅니다.</b> 용량과 대역폭이 함께 달라지므로, 올라가는지와 얼마나 빠른지를 따로 따져야 합니다.
        </p>
        <ul style={{ margin: '0 0 8px', paddingLeft: 20, lineHeight: 1.75 }}>
          <li>
            <b>전용 GPU.</b> 그래픽 카드에 붙은 메모리(VRAM)와 시스템 RAM이 따로 있습니다. VRAM은 대역폭이 높지만 용량이 작고,
            넘치는 층은 느린 시스템 RAM으로 넘어갑니다.
          </li>
          <li>
            <b>통합 메모리.</b> CPU와 GPU가 <b>같은 메모리 하나</b>를 함께 씁니다. VRAM이 따로 없어서 시스템 메모리의 큰 몫을 모델에 쓸 수 있고,
            GPU와 RAM 사이의 분할도 생기지 않습니다. 대신 대역폭은 대체로 전용 그래픽 카드의 VRAM보다 낮습니다.
          </li>
          <li>
            <b>CPU만.</b> GPU 가속 없이 시스템 RAM에서 계산합니다. 속도는 RAM 대역폭에 묶이고, CPU의 연산 능력이 먼저 한계가 되어 그 상한에 못 미칠 수도 있습니다.
          </li>
        </ul>
        <p className="dim" style={{ fontSize: 13 }}>
          아래 실습에서 장치를 고르면 그 부류에 가정한 대역폭이 함께 표시됩니다(예: 통합 메모리 16GB는 약 100 GB/s, GPU 12GB의 VRAM은 약 360 GB/s).
          제품마다 다른 근사값이지만, 같은 모델이 장치에 따라 왜 속도가 갈리는지는 이 숫자로 설명됩니다.
        </p>
      </section>

      <section id="local-sizing-lab" className="section">
        <h2>실습 · 모델 · 양자화 · 컨텍스트 · 장치를 바꿔 보며 계산하기</h2>
        <p>
          아래 계산기는 위 공식을 브라우저에서 <b>실제 코드</b>로 계산합니다. 모델을 내려받거나 실행하지는 않습니다.
          바꾸기 전에 먼저 예측해 보세요.
        </p>
        <ol style={{ margin: '6px 0 8px', paddingLeft: 20, lineHeight: 1.75 }}>
          <li>기본값(8B · Q4_K_M · 8K · GPU 12GB)에서 컨텍스트만 128K로 늘리면 어떻게 됩니까?</li>
          <li>장치를 GPU 24GB로 바꾸고 70B 모델을 고르면 GPU에 몇 층이 올라가고, 8B 모델일 때와 비교해 속도 상한은 어떻게 됩니까?</li>
          <li>통합 메모리 16GB와 GPU 12GB 중 8B 모델이 더 빠를 수 있는 쪽은 어디이고, 이유는 무엇입니까? (장치를 바꿔 가며 "계산 내역"의 대역폭과 속도 상한을 비교해 보세요.)</li>
        </ol>
        <LocalSizingLab />
        <details className="dim" style={{ fontSize: 13, marginTop: 12 }}>
          <summary style={{ cursor: 'pointer' }}>예측의 답 보기</summary>
          <p style={{ margin: '8px 0 0' }}>
            1. KV 캐시가 1 GiB에서 16 GiB로 커져 가중치(4.5 GiB)보다 훨씬 커집니다. GPU에 다 올라가지 않아 32개 층 중 16개만 GPU에 남고 나머지는 시스템 RAM으로 갑니다.
          </p>
          <p style={{ margin: '8px 0 0' }}>
            2. 70B(Q4_K_M, 8K)는 80개 층 중 42개만 GPU에 올라가고, 속도 상한은 약 3.6 토큰/초입니다. 같은 장치에서 8B는 전부 올라가 약 205 토큰/초이니 약 57배 차이입니다.
            파라미터가 약 9배인 것보다 훨씬 큰 차이로, RAM에 남은 층을 읽는 시간이 전체를 지배하기 때문입니다.
          </p>
          <p style={{ margin: '8px 0 0' }}>
            3. 8B(Q4_K_M, 8K)는 두 장치 모두에 다 올라가므로 대역폭이 높은 GPU 12GB가 빠릅니다. 대역폭이 약 360 대 100 GB/s라 속도 상한도 약 74 대 21 토큰/초입니다.
            통합 메모리의 장점은 속도가 아니라, 더 큰 모델이나 긴 컨텍스트를 분할 없이 한 메모리에 올릴 수 있다는 데 있습니다.
          </p>
        </details>
      </section>

      <section id="local-run" className="section">
        <h2>실제로 띄우기: 두 가지 대표 경로</h2>
        <p>
          실행기는 여러 가지지만 순서는 같습니다. <b>가중치를 받고, 서버를 띄우고, 요청을 보냅니다.</b>
          아래는 널리 쓰이는 두 도구의 예입니다. 내려받기와 실행은 이 사이트 밖, 여러분의 터미널에서 하는 일입니다.
        </p>
        <div className="grid-2">
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>Ollama · 모델 관리까지 대신해 주는 쪽</div>
            <pre style={{ margin: 0 }}>{`ollama pull <모델이름>    # 가중치 내려받기
ollama run <모델이름>     # 터미널에서 바로 대화
ollama ps                 # GPU/CPU 어디에 올라갔는지

# 서버 주소: http://127.0.0.1:11434
# 컨텍스트 길이를 정해서 서버 띄우기
OLLAMA_CONTEXT_LENGTH=8192 ollama serve`}</pre>
          </div>
          <div className="card">
            <div className="chip" style={{ marginBottom: 8 }}>llama.cpp · 설정을 직접 쥐는 쪽</div>
            <pre style={{ margin: 0 }}>{`llama-server -m <모델파일>.gguf -c 8192 -ngl all \\
  --host 127.0.0.1 --port 8080

# -c    컨텍스트 길이
# -ngl  GPU에 올릴 층 수 (all = 전부)
#       숫자를 주면 그만큼만 올립니다
#       (위 실습의 "분할" 상태가 이것입니다)`}</pre>
          </div>
        </div>
        <p>
          두 서버 모두 널리 쓰이는 채팅 API와 같은 모양의 경로를 엽니다. 그래서 요청은 이렇게 보냅니다.
        </p>
        <pre>{`curl http://127.0.0.1:8080/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -d '{
    "messages": [{"role": "user", "content": "한 문장으로 자기소개 해줘"}],
    "temperature": 0.7
  }'
# Ollama라면 주소를 http://127.0.0.1:11434/v1/chat/completions 로 바꾸고 "model" 항목에 모델 이름을 넣습니다`}</pre>
        <div className="callout warn">
          <b>컨텍스트 길이의 기본값을 믿지 마세요.</b> 도구마다 기본값이 다릅니다.
          어떤 도구는 모델 파일에 적힌 최대 길이를 그대로 쓰고(메모리가 모자랄 수 있습니다),
          어떤 도구는 장치 메모리에 맞춰 수천 토큰 정도의 작은 값을 기본으로 잡습니다(긴 입력이 다 들어가지 않습니다).
          모델이 긴 문서의 앞부분을 모르는 것처럼 답하면, 모델을 의심하기 전에 이 설정부터 확인합니다.
        </div>
        <p className="dim" style={{ fontSize: 12 }}>
          위 명령·주소·기본값은 2026-11-27에 각 도구의 공식 문서에서 확인한 것입니다. 도구는 자주 바뀌므로 쓰기 전에 현재 문서를 확인하세요.
          화면이 있는 앱이나 다른 실행기를 써도 정해야 하는 것은 같습니다: 어느 파일을, 얼마의 컨텍스트로, GPU에 몇 층을 올려, 어느 주소로 열 것인가.
        </p>
      </section>

      <section id="local-check" className="section">
        <h2>띄운 뒤 확인할 다섯 가지</h2>
        <div className="card padded">
          <ul className="dim" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li>
              <b>GPU에 올라갔는가</b> — 실행기의 로그나 상태 명령이 GPU/CPU 비율을 보여 줍니다. "설치는 됐는데 느리다"의 흔한 원인은
              전부 또는 일부가 CPU에서 돌고 있는 것입니다.
            </li>
            <li>
              <b>속도</b> — 첫 토큰까지의 시간(입력을 읽는 <Term id="prefill">prefill</Term>)과 초당 토큰 수(<Term id="decode">decode</Term>)를 따로 봅니다.
              계산한 상한보다 한참 낮다면 오프로딩이나 다른 프로그램의 메모리 사용을 의심합니다.
            </li>
            <li>
              <b>컨텍스트 길이</b> — 실제로 적용된 값을 확인합니다. 넘치는 입력을 오류로 알려 주는지, 조용히 잘라 내는지도 도구마다 다릅니다.
            </li>
            <li>
              <b>품질</b> — 양자화가 내 과제에서 얼마나 해로운지는 표가 아니라 내 사례로 확인합니다.
              같은 질문 묶음을 두 양자화 수준에 돌려 비교하는 것이 <ChapterRef id="prompt-evaluation" />에서 배우는 <Term id="eval-set">평가 세트</Term>의 쓰임입니다.
            </li>
            <li>
              <b>누가 접속할 수 있는가</b> — 기본 주소 127.0.0.1은 내 컴퓨터 안에서만 열립니다. 다른 기기에서 쓰려고 0.0.0.0으로 열면,
              따로 설정하지 않는 한 <b>인증 없이</b> 같은 네트워크의 누구나 요청할 수 있습니다.
            </li>
          </ul>
        </div>
      </section>

      <section id="local-limits" className="section">
        <h2>실패 사례와 한계</h2>
        <div className="callout warn">
          <b>흔한 오해.</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.75 }}>
            <li>
              <b>"파일이 메모리보다 작으면 돌아간다"</b> — KV 캐시와 런타임 몫이 더 필요합니다. 컨텍스트를 길게 잡으면 KV 캐시가 가중치만큼 커질 수 있습니다.
            </li>
            <li>
              <b>"GPU에 조금이라도 올리면 그만큼 빨라진다"</b> — 나머지 층이 느린 메모리에 있으면 전체가 그쪽에 끌려갑니다.
              다 올라가는 더 작은 모델이나 더 낮은 비트가 훨씬 빠른 경우가 많습니다.
            </li>
            <li>
              <b>"양자화는 공짜다"</b> — 가중치를 덜 정확하게 저장하는 것입니다. 4비트대가 흔한 기본값으로 쓰이고 그 아래로는 저하가 커지는 것으로 알려져 있지만,
              실제 영향은 모델과 과제마다 달라 직접 재 봐야 합니다.
            </li>
            <li>
              <b>"로컬이면 안전하다"</b> — 입력이 밖으로 나가지 않을 뿐입니다. 서버를 네트워크에 열면 노출되고,
              모델에 도구를 붙이면 뒤에서 배우는 권한(<ChapterRef id="harness-permissions" />) · 프롬프트 인젝션(<ChapterRef id="prompt-injection" />) 문제가 똑같이 생깁니다.
              내려받는 파일도 신뢰할 수 있는 출처인지 확인합니다. 일부 오래된 가중치 형식은 불러올 때 코드를 실행할 수 있습니다.
            </li>
            <li>
              <b>"파라미터가 많은 모델이 항상 낫다"</b> — 겨우 올라가서 초당 한두 토큰이 나오는 큰 모델보다,
              여유 있게 올라가는 작은 모델이 실제 작업에는 더 쓸모 있을 수 있습니다.
            </li>
          </ul>
        </div>
        <p>
          이 장의 계산은 감각용 근사입니다. 실제 파일 크기와 메모리 사용량은 모델 파일과 실행기마다 다르고, 속도 상한은 가중치 읽기만 따진 이론값입니다.
          다만 <b>"메모리 = 가중치 + KV 캐시 + 여유"</b>, <b>"속도는 대역폭에 묶인다"</b>, <b>"설정의 기본값을 확인한다"</b>는 어떤 도구를 쓰든 같습니다.
        </p>
        <p>
          여기까지가 계산 원리와 그것을 직접 돌려 보는 방법입니다. 다음 단계(<ChapterRef id="prompt-spec" />부터)에서는 이렇게 돌아가는 모델에게 일을 제대로 시키고,
          결과를 검증하는 방법을 다룹니다.
        </p>
      </section>

      <Quiz
        chapterId="local-llm"
        questions={[
          {
            q: '8B 모델의 4비트대 파일은 약 4.5 GiB입니다. 사용 가능한 GPU 메모리가 11 GiB인 장치에서 컨텍스트 길이를 128K로 설정했더니 GPU에 다 올라가지 않습니다. 가장 큰 원인은?',
            options: [
              '양자화한 가중치가 실행 중에는 원래 정밀도로 풀려 파일보다 여러 배 커졌기 때문',
              '컨텍스트 길이에 비례해 커지는 KV 캐시가 가중치보다 훨씬 커졌기 때문',
              '128K 컨텍스트에서는 가중치를 토큰 위치마다 한 벌씩 따로 올려야 하기 때문',
              'GPU 메모리는 화면 출력용으로 절반을 비워 두어 5.5 GiB만 쓸 수 있기 때문',
            ],
            answer: 1,
            explain:
              'KV 캐시는 토큰당 약 128 KiB이므로 128K 컨텍스트면 약 16 GiB입니다. 가중치 4.5 GiB보다 훨씬 큽니다. 실제로 필요한 만큼만 컨텍스트를 잡는 것이 첫 번째 조정입니다.',
            review: { label: '내 장치에 올라가는가: 메모리 예산', href: 'local-budget' },
          },
          {
            q: '80개 층 중 42개가 GPU에 올라갔는데, 속도는 전부 GPU에 올라갔을 때의 절반이 아니라 몇 분의 1밖에 나오지 않습니다. 왜 그런가요?',
            options: [
              '토큰마다 모든 층을 거치므로, 느린 메모리에 있는 층을 읽는 시간이 전체를 지배한다',
              '층의 절반 이상이 GPU에 올라가면 실행기가 과열을 막으려고 GPU 연산을 자동으로 줄인다',
              '분할 상태에서는 KV 캐시를 쓸 수 없어, 토큰마다 전체 시퀀스를 처음부터 다시 계산한다',
              '샘플링이 CPU에서 일어나므로, GPU가 계산을 끝내도 토큰을 뽑는 데 대부분의 시간이 든다',
            ],
            answer: 0,
            explain:
              '토큰당 시간은 (GPU 쪽 바이트 ÷ GPU 대역폭) + (RAM 쪽 바이트 ÷ RAM 대역폭)입니다. RAM 대역폭이 GPU의 십분의 일 수준이면 RAM에 남은 절반이 시간을 거의 다 씁니다.',
            review: { label: '실습 · 분할 상태 확인', href: 'local-sizing-lab' },
          },
          {
            q: '로컬 모델에 긴 문서를 넣고 질문했더니, 문서 앞부분의 내용을 전혀 모르는 것처럼 답합니다. 가장 먼저 확인할 것은?',
            options: [
              '문서 전체를 기억할 수 있도록 파라미터가 더 많은 모델로 바꾼다',
              'temperature를 0으로 낮춰 앞부분을 건너뛰지 않고 읽게 만든다',
              '실행기에 실제로 적용된 컨텍스트 길이가 입력보다 짧지 않은지 확인한다',
              '더 높은 비트의 양자화 파일로 바꿔 앞부분 정보가 손실되지 않게 한다',
            ],
            answer: 2,
            explain:
              '실행기의 컨텍스트 길이 기본값이 모델의 최대치보다 훨씬 작은 경우가 있습니다. 그러면 입력 일부가 모델에 들어가지 않습니다. 모델을 바꾸기 전에 설정과 로그부터 확인합니다.',
            review: { label: '실제로 띄우기 · 컨텍스트 길이 기본값', href: 'local-run' },
          },
          {
            q: '집 안 다른 기기에서도 쓰려고 로컬 서버의 주소를 0.0.0.0으로 바꿔 열었습니다. 가장 먼저 고려할 것은?',
            options: [
              '여러 기기의 요청으로 모델이 느려지므로, 더 낮은 비트의 양자화 파일로 바꾼다',
              '인증이 없어 같은 네트워크의 누구나 요청할 수 있으므로, 접근을 제한한다',
              '0.0.0.0으로 열면 통신이 자동으로 암호화되므로, 추가 조치 없이 그대로 쓴다',
              '기기마다 컨텍스트를 따로 쓰므로, 컨텍스트 길이 설정을 기기 수만큼 늘린다',
            ],
            answer: 1,
            explain:
              '127.0.0.1은 내 컴퓨터 안에서만 열리는 주소입니다. 밖으로 열면 따로 키나 방화벽을 설정하지 않는 한 누구나 모델을 쓰고 입력을 보낼 수 있습니다.',
            review: { label: '띄운 뒤 확인할 다섯 가지', href: 'local-check' },
          },
        ]}
      />
    </>
  )
}

/** 네 조각의 연결. 본문의 번호 목록(1~4)이 같은 내용을 글로 담는다. */
function LocalStackDiagram() {
  const box = { fill: '#040907', stroke: 'var(--border-strong)' }
  return (
    <div className="loop-cycle hscroll-inner">
      <svg viewBox="0 0 760 150" role="img" aria-label="로컬 실행의 네 조각: 가중치 파일을 실행기가 읽어 메모리에 올리고, 로컬 서버로 열면, 내 프로그램이 요청을 보낸다. 양자화 수준은 파일을 고를 때 정해진다.">
        <defs>
          <marker id="local-stack-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#b6bfc4" />
          </marker>
        </defs>

        <rect x={10} y={20} width={160} height={58} rx={8} {...box} />
        <text x={90} y={44} fill="var(--text)" fontSize="13" textAnchor="middle">① 가중치 파일</text>
        <text x={90} y={62} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">가중치 · 토크나이저 · 구성값</text>

        <rect x={210} y={20} width={160} height={58} rx={8} fill="#040907" stroke="#b8b2fc" />
        <text x={290} y={44} fill="var(--text)" fontSize="13" textAnchor="middle">③ 실행기</text>
        <text x={290} y={62} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">토큰화 · 행렬 곱 · 샘플링</text>

        <rect x={410} y={20} width={160} height={58} rx={8} {...box} />
        <text x={490} y={44} fill="var(--text)" fontSize="13" textAnchor="middle">④ 로컬 서버</text>
        <text x={490} y={62} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">127.0.0.1 · HTTP</text>

        <rect x={610} y={20} width={140} height={58} rx={8} fill="#050a08" stroke="#00ffb0" />
        <text x={680} y={44} fill="var(--text)" fontSize="13" textAnchor="middle">내 프로그램</text>
        <text x={680} y={62} fill="var(--text-mute)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">채팅 화면 · 스크립트</text>

        <line x1={170} y1={49} x2={208} y2={49} stroke="#b6bfc4" strokeWidth={1.6} markerEnd="url(#local-stack-arr)" />
        <line x1={370} y1={49} x2={408} y2={49} stroke="#b6bfc4" strokeWidth={1.6} markerEnd="url(#local-stack-arr)" />
        <line x1={608} y1={49} x2={572} y2={49} stroke="#b6bfc4" strokeWidth={1.6} markerEnd="url(#local-stack-arr)" />

        {/* 양자화: 파일을 고를 때 정해진다 */}
        <rect x={10} y={102} width={160} height={34} rx={8} fill="#050a08" stroke="#f2af55" />
        <text x={90} y={123} fill="var(--text)" fontSize="12" textAnchor="middle">② 양자화 수준</text>
        <line x1={90} y1={102} x2={90} y2={80} stroke="#f2af55" strokeWidth={1.4} markerEnd="url(#local-stack-arr)" />

        {/* 실행기가 정하는 것 */}
        <text x={290} y={104} fill="var(--text-dim)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">여기서 정하는 것:</text>
        <text x={290} y={120} fill="var(--text-dim)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">컨텍스트 길이 · GPU에 올릴 층 수</text>
        <text x={490} y={104} fill="var(--text-dim)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">여기서 정하는 것:</text>
        <text x={490} y={120} fill="var(--text-dim)" fontSize="10" textAnchor="middle" fontFamily="ui-monospace">주소 · 포트 · 접근 제한</text>
      </svg>
    </div>
  )
}
