---
name: AI Lab
description: "모델 내부의 구조와 작동을 친근한 질문과 정밀한 그림으로 설명하는 AI 연구실"
colors:
  mint: "#76edc7"
  mint-hover: "#a0fada"
  on-mint: "#09221d"
  blue: "#89baff"
  violet: "#b9a0ff"
  orange: "#f7b476"
  canvas: "#0d1016"
  panel: "#141923"
  dialog: "#151b25"
  selection: "#162d2b"
  line: "#29313e"
  heading: "#e6fff5"
  ink: "#f3f6fc"
  dim: "#aebacb"
  secondary-action: "#d3dce7"
  menu: "#c6cfdd"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    fontSize: "clamp(40px, 4vw, 56px)"
    fontWeight: 750
    lineHeight: 1.25
    letterSpacing: "-0.052em"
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
rounded:
  button: "7px"
  search: "9px"
  dialog: "18px"
spacing:
  icon-gap: "10px"
  filter: "12px"
  card-gap: "16px"
  row-gap: "20px"
  menu-gap: "32px"
  columns: "48px"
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
    textColor: "{colors.secondary-action}"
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
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.search}"
    padding: "9px 14px"
    width: "290px"
  part-selected:
    backgroundColor: "{colors.selection}"
    textColor: "{colors.mint}"
    rounded: "{rounded.button}"
    padding: "{spacing.filter}"
  chapter-row:
    textColor: "{colors.ink}"
    typography: "{typography.chapter}"
    rounded: "{rounded.button}"
    padding: "20px 6px"
  chapter-dialog:
    backgroundColor: "{colors.dialog}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    width: "min(540px, 93vw)"
    padding: "30px"
---

# Design System: AI Lab

## Overview

**Creative North Star: "AI 연구실"**

AI 연구실은 독자가 모델 안에서 어떤 일이 일어나는지 편하게 들여다보는 공간이다. 겹친 칩과 양쪽으로 뻗은 회로가 구조를 보여 주고, 바로 옆의 짧은 문장이 그 구조를 살펴볼 이유를 알려 준다.

“서브 에이전트는 언제 쓰는 게 좋을까?”처럼 동료에게 건넬 법한 질문으로 시작한다. 질문을 먼저 읽고 그 아래에서 기술 용어를 확인할 수 있게 글자 크기와 밝기를 나눈다. 설명은 친근하고 명료하게 쓴다.

**Key Characteristics:**

- 한글 질문과 고정폭 장 번호의 대비
- 어두운 화면에서 선택과 이동을 알려 주는 민트색
- 회로의 세부 묘사와 차분한 읽기 영역의 구분

## Colors

### Primary

민트는 주요 행동과 현재 위치를 연결한다. 주요 버튼은 민트로 채우고 어두운 글자를 얹는다. 선택한 부는 어두운 청록 바탕에 민트색 글자로 표시한다.

### Secondary

추천 질문의 강조색은 현재 순서대로 민트, 파랑, 보라, 주황이다. 같은 색을 아이콘, 장 번호, 마우스를 올린 테두리에 적용한다. 질문 본문과 이동 화살표는 공통 색을 유지한다.

### Neutral

배경 위에서 검색창과 카드의 바탕을 한 단계 밝힌다. 큰 제목은 옅은 민트빛 흰색, 일반 글자는 밝은 흰색, 원리와 부가 설명은 푸른 회색이다. 장 사이에 가는 구분선을 둔다.

**The Question First Rule.** 강조색을 지워도 장 번호와 질문만으로 같은 항목을 찾을 수 있어야 한다.

## Typography

한글과 영문 본문은 운영체제의 기본 산세리프를 따른다. Apple SD Gothic Neo와 Noto Sans KR가 한글 대체 서체다. 장 번호와 영문 표식에는 ui-monospace, Menlo, Consolas 순으로 고정폭 서체를 사용한다.

### Hierarchy

- **Display** — 첫 제목은 두 줄로 나누고 두 번째 줄에 민트를 쓴다. 1320px 화면에서 52.8px, 375px에서 32.25px로 표시된다.
- **Headline** — 추천 질문과 목차의 제목을 같은 위계로 둔다. 부 제목은 21px, 미리보기 제목은 26px이다.
- **Title / Chapter** — 카드는 두 줄 질문을 중심에 두고, 목차에서는 장 제목 아래 핵심 원리를 14px 보통 굵기로 표시한다.
- **Body** — 소개 문단은 17px, 미리보기 문단은 16px로 행간을 1.75배 확보한다. 한글은 어절 단위로 줄을 바꾸며 긴 식별자는 줄 안에서 나눌 수 있다.
- **Label / Action** — 장 번호보다 상단 영문 표식의 자간을 넓힌다(0.14em). 행동 문구에는 본문 서체를 유지한다.

## Layout

가운데 정렬한 본문 폭은 화면의 89%, 최대 1120px이다. 높이 72px인 헤더와 본문이 왼쪽 기준선을 공유한다. 소개 문구 옆의 칩 그림은 본문 폭의 55%를 쓴다. 추천 질문 네 개를 같은 너비로 놓고 목차는 왼쪽 265px의 부 선택 영역과 오른쪽 장 목록으로 나눈다.

| 화면 너비 | 배치 변화 |
|---|---|
| 1000px 이하 | 본문 폭 92%. 카드 안쪽 여백 18px. 목차 왼쪽 238px, 열 간격 25px. |
| 800px 이하 | 본문 폭 90%. 그림은 설명 아래로, 질문은 두 열로 이동한다. 부 선택은 가로 스크롤로 바뀌고 검색창은 한 줄을 채운다. |
| 520px 이하 | 헤더 높이 62px. 첫 제목은 clamp(29px, 8.6vw, 41px). 카드 안쪽 여백은 세로 15px, 가로 12px. 미리보기 안쪽 여백은 20px. |

## Elevation & Depth

화면의 글자와 상자에는 그림자가 없다. 카드 왼쪽 위에서 강조색을 바탕에 4% 섞어 대각선으로 옅어지게 한다. 미리보기는 반투명 배경(#03050bd6)으로 읽던 화면을 어둡게 덮는다. 칩 안의 빛은 SVG에 한정한다.

## Shapes

로고는 18도 기울인 세 줄이다. 칩 중앙에도 같은 표식을 넣는다. 선형 아이콘은 24단위 좌표에 굵기 1.7로 그리고 끝을 둥글게 처리한다.

**구현 주의점** — 현재 버튼, 추천 카드, 장 행의 실제 모서리는 모두 7px이다. [공통 화면 스타일](src/styles/reading.css)의 강제 규칙이 [과정 스타일](src/course/course.css)의 개별 선언보다 우선한다. 제목 색에도 [전역 제목 규칙](src/styles/crt.css)이 적용된다. 전역 스타일을 분리할 때 두 값을 다시 대조한다.

## Components

- **로고와 상단 메뉴** — 가벼운 길잡이 역할을 한다. 로고는 왼쪽, 추천 질문과 커리큘럼, 검색은 오른쪽에 둔다. 좁은 화면에서는 검색 아이콘과 접근 가능한 이름을 남긴다.
- **주요·보조 버튼** — 채운 버튼은 다음 행동을, 투명한 버튼은 미리보기를 제시한다. 마우스를 올리면 각각 배경이 밝아지거나 글자가 민트색이 된다.
- **추천 질문** — 첫 줄에 주제 아이콘, 장 번호, 우상향 화살표를 놓고 그 아래에 질문을 둔다. 카드 전체가 하나의 버튼이다.
- **검색창** — 돋보기와 입력란을 한 테두리로 묶는다. 입력 중에는 바깥 테두리가 민트색이다. 결과가 없으면 안내 문구와 전체 보기로 돌아가는 동작을 제공한다.
- **부 선택과 장 행** — 선택한 부는 눌림 상태와 색상으로 표시한다. 장 행에서는 번호, 질문과 원리, 오른쪽 화살표가 한 단위로 움직인다. 마우스를 올리면 바탕을 밝히고 제목을 민트색으로 바꾼다.
- **장 미리보기** — 제목, 짧은 판단 기준, 핵심 원리와 과제, 앞뒤 이동 순으로 읽는다. 높이는 90dvh 이내다. 열면 제목에 초점을 두고 닫으면 원래 버튼으로 돌아간다.
- **공통 상태** — 키보드 초점은 바깥으로 3px 띄운 2px 민트색 윤곽선이다. 버튼을 누르면 아래로 1px 이동한다. 배경, 테두리 색과 이동 전환은 120ms다. 비활성 버튼은 불투명도 45%로 표시한다.

## Do's and Don'ts

### Do:

- **Do** 질문을 먼저 읽을 수 있게 장 제목과 핵심 원리의 위계를 구분한다.
- **Do** 추천 질문의 아이콘, 장 번호, 호버 테두리에 같은 강조색을 쓴다.
- **Do** 검색과 미리보기를 닫은 뒤 다시 탐색할 위치가 보이게 한다.

### Don't:

- **Don't** 지나치게 딱딱한 설명이나 기술 용어 나열로 질문을 대신하지 않는다.
- **Don't** 카드 색만으로 장을 구분하거나 선택 여부를 전달하지 않는다.
- **Don't** 칩 그림의 발광 효과를 본문 글자나 조작 버튼에 확대 적용하지 않는다.
