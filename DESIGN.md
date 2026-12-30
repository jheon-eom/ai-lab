---
name: "Vibe Coding Lab"
description: "AI 연구실의 공통 탐색, 읽기, 그림과 비교 실험을 위한 웹 디자인 시스템"
colors:
  mint: "#76edc7"
  mint-hover: "#a0fada"
  on-mint: "#09221d"
  blue: "#89baff"
  violet: "#b9a0ff"
  orange: "#f7b476"
  warning: "#ffacaf"
  canvas: "#0d1016"
  paper: "#141923"
  modal: "#151b25"
  line: "#29313e"
  heading: "#e6fff5"
  ink: "#f3f6fc"
  body: "#ced7e5"
  dim: "#aebacb"
  menu: "#c6cfdd"
  secondary: "#d3dce7"
  selected: "#162d2b"
  option: "#1e2634"
  choice-line: "#367a6c"
  track: "#293446"
  code: "#bed8ff"
  code-bg: "#101620"
  input-bg: "#1e2b41"
  process-bg: "#302942"
  placeholder: "#95a4b8"
  field-line: "#343e50"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    fontSize: "clamp(40px, 4vw, 56px)"
    fontWeight: 750
    lineHeight: 1.25
    letterSpacing: "-0.052em"
  display-mobile:
    fontSize: "clamp(29px, 8.6vw, 41px)"
    fontWeight: 750
    lineHeight: 1.25
    letterSpacing: "-0.052em"
  card-label-mobile:
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0.07em"
  headline:
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.038em"
  title:
    fontSize: "19px"
    fontWeight: 620
    lineHeight: 1.48
    letterSpacing: "-0.035em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "-0.025em"
  label:
    fontFamily: "ui-monospace, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0.07em"
  action:
    fontSize: "15px"
    fontWeight: 650
    lineHeight: "22px"
    letterSpacing: "-0.4px"
  chapter:
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.6
    letterSpacing: "-0.4px"
  reading-title:
    fontSize: "clamp(32px, 3.2vw, 44px)"
    fontWeight: 750
    lineHeight: 1.25
    letterSpacing: "-0.04em"
  reading-heading:
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.038em"
  reading-body:
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.86
    letterSpacing: "-0.4px"
  reading-intro:
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.75
    letterSpacing: "-0.4px"
  caption:
    fontSize: "14px"
    fontWeight: 400
  choice:
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.6
  code:
    fontFamily: "ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.9em"
    lineHeight: 1.7
  reading-mobile:
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.86
  reading-title-mobile:
    fontSize: "30px"
    fontWeight: 750
    lineHeight: 1.25
  reading-heading-mobile:
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.4
  compact-label:
    fontSize: "13px"
  fine-label:
    fontSize: "12px"
  part-title:
    fontSize: "21px"
    fontWeight: 700
  lead:
    fontSize: "17px"
    lineHeight: 1.75
  brand:
    fontSize: "23px"
    fontWeight: 750
rounded:
  button: "7px"
  search: "9px"
  dialog: "18px"
  panel: "14px"
  node: "10px"
  track: "3px"
  keycap: "5px"
spacing:
  icon-gap: "10px"
  filter: "12px"
  card-gap: "16px"
  row-gap: "20px"
  menu-gap: "32px"
  columns: "48px"
  tap: "44px"
  panel-inset: "24px"
  section-gap: "60px"
  mobile-inset: "14px"
  mobile-section: "40px"
components:
  button-primary:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.on-mint}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "13px 20px"
  button-primary-hover:
    backgroundColor: "{colors.mint-hover}"
  button-secondary:
    textColor: "{colors.secondary}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "13px 20px"
  button-secondary-hover:
    textColor: "{colors.mint}"
  navigation:
    textColor: "{colors.menu}"
  question-card:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.button}"
    padding: "22px 24px 23px"
  search:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.search}"
    padding: "9px 14px"
    width: "290px"
  part-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.mint}"
    rounded: "{rounded.button}"
    padding: "{spacing.filter}"
  chapter-row:
    textColor: "{colors.ink}"
    typography: "{typography.chapter}"
    rounded: "{rounded.button}"
    padding: "20px 6px"
  chapter-dialog:
    backgroundColor: "{colors.modal}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    width: "min(540px, 93vw)"
    padding: "30px"
  reading-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.body}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel-inset}"
  choice-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.mint}"
    typography: "{typography.choice}"
    rounded: "{rounded.button}"
    padding: "9px 4px"
  code-panel:
    backgroundColor: "{colors.code-bg}"
    textColor: "{colors.code}"
    rounded: "{rounded.panel}"
    padding: "20px 0"
  comparison:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.menu}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel-inset}"
---

# Design System: Vibe Coding Lab

## Overview

**Creative North Star: "AI 연구실"**

AI 연구실에서는 독자가 직접 질문을 고르고, 모델 내부에서 정보가 이동하는 과정을 따라간다. “서브 에이전트는 언제 효율적일까?”처럼 동료와 주고받을 법한 말로 시작한다. 질문에 이어 실제로 비교할 두 방법과 판정 근거를 보여 준다.

화면마다 같은 위치에 목차, 참고서, 실험실과 검색을 둔다. 글을 읽다가 계산 근거를 확인하고 돌아와도 어떤 문단과 조건을 보고 있었는지 알 수 있어야 한다. 조작하지 않는 독자도 기본 결과와 반례까지 읽을 수 있게 한다.

**Key Characteristics:**

- 질문을 먼저 읽고 그 아래에서 원리와 근거를 확인하는 한글 위계
- 선택과 탐색을 이어 주는 민트색, 용도를 글자로 밝힌 비교 막대
- 같은 입력을 연결하는 흐름 그림, 코드 줄, 실행 결과
- 창 너비가 달라져도 같은 이름과 순서를 유지하는 학습 메뉴

## Colors

### Primary

주요 이동 버튼은 민트 바탕에 짙은 글자를 쓴다. 선택한 부와 단계는 어두운 청록 바탕, 민트색 글자, 선택 상태 속성을 조합한다. 현재 본문 단계와 조건에는 밑줄도 표시한다. 키보드 초점에는 민트색 2px 윤곽선을 3px 띄운다. 검색창은 입력 중 바깥 테두리를 밝힌다.

### Secondary

| 용도 | 표현 | 함께 보여 줄 정보 |
|---|---|---|
| 추천 질문 | 민트·파랑·보라·주황 순서로 아이콘과 장 번호, 호버 테두리를 맞춘다. | 장 번호와 질문 |
| 흐름 그림 | 메인 요청은 민트, 입력 자료는 파랑, 마지막 대조는 보라로 구분한다. | 요청 ID, 파일명, 관찰값과 단계 설명 |
| 비교 막대 | 한 지표 안에서 파랑은 직접 수행, 민트는 위임이다. | 각 막대의 왼쪽에 방식, 오른쪽에 값과 단위 |
| 컨텍스트 구성 | 파랑은 공통 입력, 민트는 추가 자료다. | 각 항목이 차지하는 양을 설명한 문장 |
| 결과 해설 | 추가 토큰은 주황, 요청 ID가 빠져 대조할 수 없는 상태는 연한 빨강으로 표시한다. | 변화량, 누락 이유와 복구 방법 |

**The Question First Rule.** 색을 없애도 장 번호와 질문, 비교 방식과 단위, 현재 선택을 읽을 수 있어야 한다.

### Neutral

화면 바탕은 canvas, 일반 학습 패널은 paper, 코드는 code-bg, 대화상자는 modal을 쓴다. 큰 제목에는 heading, 장 목록과 결과에는 ink, 읽기 문단에는 body, 부가 설명에는 dim을 쓴다. [system.css](src/course/system.css)에 공통 색과 보조 경계색을 둔다.

## Typography

한글 질문과 설명은 운영체제 산세리프를 따른다. 대체 서체는 Apple SD Gothic Neo와 Noto Sans KR다. 장 번호, 파일명, 요청 ID, 코드는 ui-monospace, Menlo, Consolas 순으로 표시한다. 숫자는 비교하기 쉽게 표에서 같은 자릿수 폭을 사용한다.

### Hierarchy

| 역할 | 넓은 화면 | 작은 화면 | 쓰임 |
|---|---|---|---|
| 홈 제목 | 40~56px, 750 | 520px 이하에서 29~41px | 두 번째 줄에 핵심 행동을 강조 |
| 장·참고서·실험실 제목 | 32~44px, 750 | 680px 이하에서 30px | 질문 한 개, 행간 1.25 |
| 읽기 소제목 | 26px, 700 | 22px | 단계와 주제 전환 |
| 도입과 본문 | 20px와 18px | 각 16px | 도입은 행간 1.75, 본문은 1.86 |
| 코드 | 16px 기준 0.9em | 14px 기준 0.9em | 들여쓰기를 유지하고 긴 줄은 내부에서 개행 |
| 도표와 보조 설명 | 14~16px | 12~16px | 수치 옆에 단위를 명시 |

한글은 어절 단위로 줄을 바꾼다. 긴 식별자나 경로는 화면을 밀어내지 않게 나눈다. 검색 입력은 모바일에서도 16px를 유지한다.

## Layout

본문과 헤더는 가운데 정렬한 최대 1120px 영역을 공유한다. 넓은 화면에서 너비는 89%다. 홈은 왼쪽 설명과 오른쪽 칩 그림, 네 개의 질문, 부 선택과 장 목록 순서다. 장 화면은 230px 목차와 최대 750px 읽기 열로 구성한다. 참고서와 실험실은 최대 740px의 한 열을 쓴다.

| 기준 | 변화 |
|---|---|
| 너비 1000px 이하 | 전체 폭 92%, 홈 목차 열 238px |
| 960px 이하 | 본문 목차가 글 위의 세 열로 이동 |
| 800px 이하 | 전체 폭 90%, 홈 질문 두 열, 가로로 탐색하는 부 선택, 검색 단축키 숨김 |
| 680px 이하 | 헤더를 로고·검색과 탐색 링크 두 줄로 구성. 학습 패널 안쪽 여백 14px, 단계 간격 40px |
| 520px 이하 | 홈 질문과 미리보기 안쪽 여백 축소, 검색 결과의 분류와 제목을 두 줄로 표시 |
| 높이 550px 이하 | 헤더와 목차 고정을 풀어 가려지는 내용을 줄임 |

고정 헤더는 넓은 화면에서 72px 높이다. 이동 대상은 헤더 위쪽 경계에서 96px, 두 줄 메뉴에서는 120px를 확보한다. 읽기 위치는 단계와 내부 문단, 문단 안에서 이동한 거리를 저장한다. 넓은 화면의 단계 간격은 60px, 패널 여백은 24px다.

## Elevation & Depth

텍스트와 패널에는 그림자를 쓰지 않는다. 가는 경계와 바탕 밝기로 영역을 나눈다. 카드의 강조색은 왼쪽 위에 4%만 섞는다. 검색과 장 미리보기 대화상자만 반투명 배경으로 나머지 화면을 가린다. 회로의 빛은 홈의 칩 그림 안에 둔다.

## Shapes

로고는 기울어진 세 줄, 아이콘은 24단위 좌표와 1.7 굵기의 둥근 선을 쓴다. 버튼과 추천 카드, 장 행은 7px, 검색창은 9px, 흐름 그림의 시작과 끝은 10px, 학습 패널은 14px, 대화상자는 18px로 모서리를 둥글린다. 3px 반경의 막대는 길이로 양을 표현한다.

## Components

### 탐색과 복귀

- [Header와 Results](src/course/Header.tsx)는 홈, 본문, 참고서, 실험실에서 공유한다. 홈에는 추천 질문도 표시한다. 다른 화면에서는 검색창을 대화상자에 열어 현재 위치를 유지한다. 검색 아이콘 또는 `/`로 열고 Esc로 닫는다.
- [SearchField](src/course/Controls.tsx)는 키워드와 명령어를 받는다. [탐색 자료](src/course/navigation.ts)의 실제 문단, 참고서, 실험실은 바로 연결한다. 준비 중인 장은 미리보기로 안내한다. 결과가 없을 때 검색어를 수정할 수 있게 입력창을 유지한다.
- 홈에서 미리보기만 열었다면 ‘다시 보기’, 본문을 읽었다면 ‘이어 읽기’를 우선 표시한다. 읽기와 미리보기 기록을 따로 둔다. 저장을 차단해도 열린 앱 안에서 이동할 수 있다.
- 장 미리보기에는 판단 기준, 원리와 과제를 담는다. 완성된 본문만 읽기 링크를 제공한다. 대화상자는 폭 540px와 화면의 93% 중 작은 값, 높이 90dvh 이내로 제한한다.

### 그림·코드·실험

- [Choices와 Panel](src/course/Controls.tsx)을 조합한다. 단계나 조건을 한 개만 고를 때 Choices에 한국어 그룹 이름, 키와 표시명, 현재 값, 변경 함수를 전달한다. Panel의 logs, trace, lab은 같은 경계와 모서리를 공유한다.
- [흐름 그림과 코드](src/course/Flow.tsx)는 단계 선택과 이전·다음 조작을 제공한다. 코드 한 줄을 선택하면 대응 단계와 중간값을 갱신한다. 첫 단계와 마지막 단계에서 갈 수 없는 방향은 비활성으로 표시한다.
- [비교 실험](src/course/Comparison.tsx)은 가정 표시, 조건, 방식별 수치, 해석, 계산 근거 순서다. 각 지표에서 가장 긴 막대를 100%로 둔다. 측정되지 않은 값은 ‘기록 없음’으로 표시한다. 초기화하면 기본 조건으로 돌아간다.

### 상호작용

상단 메뉴와 학습 조작은 최소 높이 44px를 확보한다. 일반 설정에서는 120ms 동안 배경색과 경계색을 전환하고, 누를 때 1px 내린다. 동작 줄이기 설정에서는 이 효과와 그림의 흐름 애니메이션을 생략한다. 선택된 상태와 해설은 즉시 바뀐다.

## Do's and Don'ts

### Do:

- **Do** 동료에게 물을 법한 자연스러운 질문으로 시작하고 근거가 되는 자료를 바로 이어서 보여 준다.
- **Do** 막대마다 비교 대상과 수치, 단위를 붙이고 모르는 값은 이유를 설명한다.
- **Do** 새 장에서 검색, 초점 복귀, 저장 차단, 작은 화면과 동작 줄이기를 함께 확인한다.

### Don't:

- **Don't** 미리보기 열람을 본문 읽기나 학습 완료로 계산하지 않는다.
- **Don't** 구버전 전역 스타일을 새 과정의 공통 진입점에 다시 불러오지 않는다.
- **Don't** 실험 수치를 실제 제품의 보장된 성능처럼 제시하지 않는다.
