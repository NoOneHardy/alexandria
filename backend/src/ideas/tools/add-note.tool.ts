import {addNoteSchema} from '@alexandria/common/add-note-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function addNoteTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'add_note',
    {
      title: 'Add a note to an Idea',
      description:
        "Add free text to an Idea's history: a thought, a piece of research or a critique. A note is attributed to the person and to you, and can never be edited or deleted, so write it as you mean it. Use add_question or add_assumption instead when the note is really an open question or something the Idea takes for granted. Pass the version of the Idea you last read; if the Idea changed since, the note is refused and you should read it again.",
      inputSchema: addNoteSchema,
      outputSchema: ideaSchema
    },
    (note) => {
      const idea = ideaSchema.parse(ideas.addNote(actor, note))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
