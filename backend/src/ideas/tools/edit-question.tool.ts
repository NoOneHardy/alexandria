import {editQuestionSchema} from '@alexandria/common/edit-question-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function editQuestionTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'edit_question',
    {
      title: "Edit an Idea's Question",
      description:
        "Correct the wording of one of an Idea's Questions, keeping what it asks. To ask something different, add a new Question with add_question instead. Its answer and Blocking flag stay as they are. Pass the version of the Idea you last read; if the Idea changed since, the edit is refused and you should read it again.",
      inputSchema: editQuestionSchema,
      outputSchema: ideaSchema
    },
    (edit) => {
      const idea = ideaSchema.parse(ideas.editQuestion(actor, edit))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
