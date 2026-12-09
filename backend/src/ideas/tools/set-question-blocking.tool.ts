import {ideaSchema} from '@alexandria/common/idea-schema'
import {setQuestionBlockingSchema} from '@alexandria/common/set-question-blocking-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function setQuestionBlockingTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'set_question_blocking',
    {
      title: 'Mark a Question Blocking or not',
      description:
        "Say whether one of an Idea's Questions is Blocking: true when it must be answered before the Idea can be Shaped, false when it can stay open. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.",
      inputSchema: setQuestionBlockingSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.setQuestionBlocking(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
