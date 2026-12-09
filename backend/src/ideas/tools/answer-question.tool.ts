import {answerQuestionSchema} from '@alexandria/common/answer-question-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function answerQuestionTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'answer_question',
    {
      title: "Answer an Idea's Question",
      description:
        "Record the answer to one of an Idea's Questions, found in its questions (from get_idea). Answer only with what the person told you or what you found out and can back up, not a guess. Answering a Question that already has an answer revises it; the earlier answer stays in the Contributions. Pass the version of the Idea you last read; if the Idea changed since, the answer is refused and you should read it again.",
      inputSchema: answerQuestionSchema,
      outputSchema: ideaSchema
    },
    (answer) => {
      const idea = ideaSchema.parse(ideas.answerQuestion(actor, answer))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
