import {ideaIdSchema} from '@alexandria/common/idea-id-schema'
import {ideaWithOpenProposalsSchema} from '@alexandria/common/idea-with-open-proposals-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {Proposals} from '../../proposals/index.ts'
import type {Ideas} from '../models/ideas.ts'

export function getIdeaTool(
  server: McpServer,
  ideas: Ideas,
  proposals: Proposals
): void {
  server.registerTool(
    'get_idea',
    {
      title: 'Get an Idea',
      description:
        "Read one Idea with its linked Problems, its Questions (each Blocking or not, with its answer or null while open), its Links to other Ideas (each with this Idea's relationship to the linked Idea, and the linked Idea's id and Title), its mergedIntoTitle (the Title of the Idea it was merged into, or null), its Contributions, its openProposals still waiting for a person to decide, its stage, the missingRequirements it still lacks for the next stage, its handOffBrief, and its current version. Changes to an Idea need that version. The handOffBrief is a Markdown summary of the Idea for whoever continues the work: a Ready Idea that wasn't merged into another already has one, which follows every change to the Idea; a Graduated Idea keeps the one stored at Graduation, with its graduationLink added; it is null for any other Idea. An Idea with a mergedIntoTitle is frozen as a record: every change to it is refused, so work on the Idea it was merged into, its merged-into Link, instead.",
      inputSchema: ideaIdSchema,
      outputSchema: ideaWithOpenProposalsSchema
    },
    ({ideaId}) => {
      const idea = ideaWithOpenProposalsSchema.parse({
        ...ideas.get(ideaId),
        openProposals: proposals.listOpenForIdea(ideaId)
      })
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
