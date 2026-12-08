import {
  type WhoamiOutput,
  whoamiOutputSchema
} from '@alexandria/common/whoami-output-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'

export function whoamiTool(server: McpServer, actor: AgentActor): void {
  server.registerTool(
    'whoami',
    {
      title: 'Who am I',
      description:
        'The Alexandria Account and the Agent this connection acts as.',
      outputSchema: whoamiOutputSchema
    },
    () => {
      const output: WhoamiOutput = {
        account: {id: actor.accountId, displayName: actor.displayName},
        agent: actor.agent
      }
      return {
        content: [{type: 'text', text: JSON.stringify(output)}],
        structuredContent: output
      }
    }
  )
}
