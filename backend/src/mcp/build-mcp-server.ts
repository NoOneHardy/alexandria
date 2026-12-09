import {McpServer} from '@modelcontextprotocol/server'
import {whoamiTool} from '../accounts/index.ts'
import {type Ideas, saveIdeaTool} from '../ideas/index.ts'
import type {AgentActor} from '../shared/models/agent-actor.ts'

export function buildMcpServer(actor: AgentActor, ideas: Ideas): McpServer {
  const server = new McpServer({name: 'alexandria', version: '1.0.0'})
  whoamiTool(server, actor)
  saveIdeaTool(server, actor, ideas)
  return server
}
