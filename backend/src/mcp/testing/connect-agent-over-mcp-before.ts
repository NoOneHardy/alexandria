import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {afterAll, afterEach, beforeAll, beforeEach} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgent} from '../../auth/authorization-server/testing/connect-agent.ts'
import type {RegisteredClient} from '../../auth/authorization-server/testing/registered-client.ts'
import {connectMcpClient} from './connect-mcp-client.ts'

interface AgentOverMcp {
  readonly client: RegisteredClient
  readonly mcp: Client
}

/**
 * Connects an Agent to a fresh app in a hook, so the connection's cost stays out
 * of the tests. With 'all' the spec file shares one app: each test must make
 * its own Ideas and Problems and expect others in the database. With 'each'
 * every test gets an empty database.
 */
export function connectAgentOverMcpBefore(scope: 'all' | 'each'): AgentOverMcp {
  let app: FastifyInstance | undefined
  let connection: AgentOverMcp | undefined
  const [before, after] =
    scope === 'all' ? [beforeAll, afterAll] : [beforeEach, afterEach]

  before(async () => {
    app = buildTestApp()
    const {client, accessToken} = await connectAgent(app)
    connection = {client, mcp: await connectMcpClient(app, accessToken)}
  })
  after(async () => {
    await connection?.mcp.close()
    await app?.close()
    connection = undefined
    app = undefined
  })

  function readConnection(): AgentOverMcp {
    if (connection === undefined) {
      throw new Error('The Agent connects only inside a test')
    }
    return connection
  }
  return {
    get client() {
      return readConnection().client
    },
    get mcp() {
      return readConnection().mcp
    }
  }
}
