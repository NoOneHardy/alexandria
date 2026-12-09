import {addQuestionSchema} from '@alexandria/common/add-question-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function addQuestionTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'add_question',
    {
      title: 'Add a Question to an Idea',
      description:
        'Record something that is still open about an Idea, as one short question. Add the questions you notice while discussing an Idea, so they are not lost. Set blocking to true only for a question that must be answered before the Idea can be Shaped; leave it false for one that can stay open. Pass the version of the Idea you last read; if the Idea changed since, the Question is refused and you should read it again.',
      inputSchema: addQuestionSchema,
      outputSchema: ideaSchema
    },
    (question) => {
      const idea = ideaSchema.parse(ideas.addQuestion(actor, question))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
