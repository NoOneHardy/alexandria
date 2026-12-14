import {captureIdeaSchema} from '@alexandria/common/capture-idea-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function saveIdeaTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'save_idea',
    {
      title: 'Save an Idea',
      description: `Save a new Idea to the collection. Give it a title of a few words that names it, not a sentence, in at most ${String(TITLE_MAX_LENGTH)} characters; Titles are unique regardless of case, so if another Idea already holds the Title the save is refused with that Idea's id. To change the Title later, use rename_idea. Put what the Idea is in the coreStatement; you cannot rewrite it later, only the person can, in Alexandria itself, so suggest a new wording to them instead. Always pick its ideaType: software, physical-product, business or creative-work for Ideas that can mature, or other for stray thoughts that stay outside the lifecycle. To change it later, use set_idea_type. Give its scale when it is clear: small for something one person or a small team could make, large for something much bigger; otherwise leave it out and set it later with set_scale. Also supply the questions that are still open about it and the assumptions it takes for granted, so they are recorded from the start. Link the Problems it addresses by passing their problemIds; find them with list_problems or create them with create_problem first. A new Idea starts as a Spark.`,
      inputSchema: captureIdeaSchema,
      outputSchema: ideaSchema
    },
    (input) => {
      const idea = ideaSchema.parse(ideas.capture(actor, input))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
