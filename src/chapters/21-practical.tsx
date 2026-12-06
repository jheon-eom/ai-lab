import { ChapterHeader } from '../components/ChapterHeader'
import { ChapterTerms } from '../components/ChapterTerms'
import { LearningObjectives } from '../components/LearningObjectives'
import { LabShortcut } from '../components/LabShortcut'
import { AdvancedSection } from '../components/AdvancedSection'
import { Quiz } from '../components/Quiz'
import { chapters } from './index'
import { practiceLessons } from './practical-content'
import { PracticeFigure } from '../viz/PracticeFigures'
import {
  DocumentLab,
  EvidenceLab,
  KoreanSearchLab,
  OperationsLab,
  StrategyLab,
} from '../labs/practice/PracticeLabs'
import { Fragment, type ComponentType } from 'react'

function PracticeChapter({ id, Lab }: { id: string; Lab: ComponentType }) {
  const lesson = practiceLessons[id]
  return (
    <>
      <ChapterHeader eyebrow="00 · 실전 설계" title={lesson.title} lead={lesson.lead} />
      <LabShortcut anchor={`${id}-lab`} label="사례로 먼저 이해하기" />
      {/* 체크리스트는 아래 「내 업무에 적용해 보기」에 그대로 나오므로 목표에는 핵심 한 줄만 둔다. */}
      <LearningObjectives items={[lesson.takeaway]} />
      <details className="practice-prereqs">
        <summary>먼저 읽으면 좋은 내용</summary>
        <nav aria-label="선행 학습">
          {lesson.prereqs.map((prereq) => (
            <a key={prereq} href={`#${prereq}`}>
              {chapters.find((c) => c.id === prereq)?.title ?? prereq} →
            </a>
          ))}
        </nav>
        <p>
          이미 익숙한 내용이라면 바로 실습해도 좋아요. 계산식과 개발자 내용은 아래 심화 영역에서
          따로 볼 수 있어요.
        </p>
      </details>
      <ChapterTerms ids={lesson.terms} />
      <section className="section" id={`${id}-lab`}>
        <h2>먼저 직접 확인해 보세요</h2>
        <Lab />
      </section>
      {lesson.sections.map((section) => (
        <section className="section" id={section.id} key={section.id}>
          <h2>{section.title}</h2>
          {/* 그림은 그것이 설명하는 문단 바로 뒤에 둔다(기본은 첫 문단). */}
          {section.paragraphs.map((p, i) => (
            <Fragment key={p}>
              <p>{p}</p>
              {i === (section.figureAfter ?? 0) && section.figure && (
                <PracticeFigure id={section.figure} />
              )}
            </Fragment>
          ))}
          {section.points && (
            <ol className="practice-checklist">
              {section.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          )}
        </section>
      ))}
      <AdvancedSection
        id={`${id}-advanced`}
        title={lesson.advanced.title}
        summary="기본 개념이 익숙해졌다면 계산식과 구현 판단으로 이어가세요."
      >
        {lesson.advanced.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </AdvancedSection>
      <section className="section" id={`${id}-apply`}>
        <h2>내 업무에 적용해 보기</h2>
        <ol className="practice-checklist">
          {lesson.checklist.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
      </section>
      {id === 'llm-operations' && (
        <section className="section practice-capstone" id="practice-capstone">
          <h2>최종 과제 · 한국어 팀 문서 도우미 설계하기</h2>
          <p>
            실제 비공개 자료 대신 직접 만든 문서 5개로 시작하세요. 아래 산출물을 만들면 이번 과정의
            개념을 하나의 설계로 연결할 수 있습니다.
          </p>
          <ol className="practice-checklist">
            <li>현행·폐기·권한 제한 문서를 포함한 작은 문서 목록</li>
            <li>답할 수 있는 질문, 답이 없는 질문, 충돌하는 자료를 포함한 평가 질문 10개</li>
            <li>질문별 관련 문서 ID와 원문 근거 구절, 보류해야 하는 조건</li>
            <li>프롬프트·검색·계산 도구를 나눈 처리 흐름과 실패 시 사람에게 넘기는 기준</li>
            <li>입력·출력·캐시·재시도 가정이 드러나는 월 비용표와 품질·지연 지표</li>
          </ol>
          <p>
            완료 기준: 정답뿐 아니라 왜 틀렸는지 설명할 수 있고, 문서 한 개가 갱신되거나 삭제됐을 때
            다시 검사할 경로가 있어야 합니다. 동료에게 근거와 실패 사례를 검토받아 보세요.
          </p>
        </section>
      )}
      <Quiz chapterId={id} questions={lesson.questions} />
      <section className="section practice-sources" id={`${id}-sources`}>
        <h2>더 공부할 공식 자료</h2>
        <p>
          설명과 실습은 이 사이트의 교육용 구성입니다. 아래 자료에서 개념과 실제 서비스의 조건을
          확인할 수 있어요. 자료 확인: 2026년 11월 28일.
        </p>
        <ul>
          {lesson.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.title} <span className="practice-external">새 창 ↗</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
export function ReliabilityChapter() {
  return <PracticeChapter id="reliability" Lab={EvidenceLab} />
}
export function KoreanRagChapter() {
  return <PracticeChapter id="korean-rag" Lab={KoreanSearchLab} />
}
export function ModelAdaptationChapter() {
  return <PracticeChapter id="model-adaptation" Lab={StrategyLab} />
}
export function MultimodalChapter() {
  return <PracticeChapter id="multimodal" Lab={DocumentLab} />
}
export function LlmOperationsChapter() {
  return <PracticeChapter id="llm-operations" Lab={OperationsLab} />
}
