import {McpServer} from '@modelcontextprotocol/server'
import {whoamiTool} from '../accounts/index.ts'
import {
  getIdeaTool,
  type Ideas,
  linkProblemTool,
  moveStageTool,
  saveIdeaTool,
  unlinkProblemTool
} from '../ideas/index.ts'
import {
  createProblemTool,
  listProblemsTool,
  type Problems
} from '../problems/index.ts'
import type {AgentActor} from '../shared/models/agent-actor.ts'

export function buildMcpServer(
  actor: AgentActor,
  {ideas, problems}: {ideas: Ideas; problems: Problems}
): McpServer {
  const server = new McpServer({name: 'alexandria', version: '1.0.0'})
  whoamiTool(server, actor)
  saveIdeaTool(server, actor, ideas)
  getIdeaTool(server, ideas)
  linkProblemTool(server, actor, ideas)
  unlinkProblemTool(server, actor, ideas)
  moveStageTool(server, actor, ideas)
  createProblemTool(server, problems)
  listProblemsTool(server, problems)
  return server
}
