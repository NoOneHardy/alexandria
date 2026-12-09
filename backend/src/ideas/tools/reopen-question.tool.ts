import {ideaAndQuestionSchema} from '@alexandria/common/idea-and-question-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function reopenQuestionTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'reopen_question',
    {
      title: "Reopen an Idea's Question",
      description:
        'Make an answered Question open again, when its answer can no longer be trusted. The answer it had stays in the Contributions. Reopen only when the person agrees the answer no longer holds. Pass the version of the Idea you last read; if the Idea changed since, the reopen is refused and you should read it again.',
      inputSchema: ideaAndQuestionSchema,
      outputSchema: ideaSchema
    },
    (reopen) => {
      const idea = ideaSchema.parse(ideas.reopenQuestion(actor, reopen))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
