import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {connectAgent} from '../../auth/authorization-server/testing/connect-agent.ts'
import type {RegisteredClient} from '../../auth/authorization-server/testing/registered-client.ts'
import {connectMcpClient} from './connect-mcp-client.ts'

export async function connectAgentOverMcp(
  app: FastifyInstance,
  options: Parameters<typeof connectAgent>[1] = {}
): Promise<{client: RegisteredClient; mcp: Client}> {
  const {client, accessToken} = await connectAgent(app, options)
  return {client, mcp: await connectMcpClient(app, accessToken)}
}
