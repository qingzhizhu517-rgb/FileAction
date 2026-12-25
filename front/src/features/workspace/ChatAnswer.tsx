import { AnswerResult } from './AnswerResult'
import type { ContextPreview } from '../../shared/types'
import type { AnswerEnvelope } from './useWorkspaceRun'
import { Markdown } from '../../shared/Markdown'

/** Render the validated answer and its questions as one conversation turn. */
export function ChatAnswer({answer, snapshot}: {answer: AnswerEnvelope; snapshot: Pick<ContextPreview, 'manifest'>}) {
  const questions = answer.questions.filter(question => !answer.summary.includes(question))
  return <article className="chat-agent-turn" aria-label="文启的回复">
    <div className="chat-avatar" aria-hidden="true">启</div>
    <div className="chat-agent-content"><small>文启</small>
      <Markdown className="chat-answer-text" text={answer.summary} />
      {questions.map((question, index) => <Markdown className="chat-question" text={question} key={index} />)}
      {(answer.claims.length > 0 || answer.artifact) && <details className="chat-sources"><summary>查看依据和完整结果</summary><AnswerResult answer={answer} snapshot={snapshot} /></details>}
    </div>
  </article>
}
