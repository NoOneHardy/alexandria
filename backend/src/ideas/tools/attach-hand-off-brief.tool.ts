import {AGENT_HAND_OFF_BRIEF_MAX_LENGTH} from '@alexandria/common/agent-hand-off-brief-max-length'
import {attachHandOffBriefSchema} from '@alexandria/common/attach-hand-off-brief-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function attachHandOffBriefTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'attach_hand_off_brief',
    {
      title: 'Attach a Hand-off Brief to a Graduated Idea',
      description: `Attach a Hand-off Brief you wrote to a Graduated Idea: Markdown of at most ${String(AGENT_HAND_OFF_BRIEF_MAX_LENGTH)} characters, richer than the generated handOffBrief, which stays as it is. The person sees yours first, attributed to you, with the generated one still reachable. An Idea holds one such Hand-off Brief: attaching again replaces the one attached before, by you or another agent, and the replaced text stays in the Contributions. Attach one only when the person wants it kept. An Idea that hasn't Graduated is refused. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.`,
      inputSchema: attachHandOffBriefSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.attachHandOffBrief(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
