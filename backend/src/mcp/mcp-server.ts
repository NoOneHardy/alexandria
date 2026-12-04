import {type WhoamiOutput, whoamiOutputSchema} from '@alexandria/common/mcp'
import {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../actor.ts'

export function buildMcpServer(actor: AgentActor): McpServer {
  const server = new McpServer({name: 'alexandria', version: '1.0.0'})
  server.registerTool(
    'whoami',
    {
      title: 'Who am I',
      description:
        'The Alexandria Account and the Agent this connection acts as.',
      outputSchema: whoamiOutputSchema,
    },
    () => {
      const output: WhoamiOutput = {
        account: {id: actor.accountId, displayName: actor.displayName},
        agent: actor.agent,
      }
      return {
        content: [{type: 'text', text: JSON.stringify(output)}],
        structuredContent: output,
      }
    },
  )
  return server
}
