import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {afterAll, afterEach, beforeAll, beforeEach} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgent} from '../../auth/authorization-server/testing/connect-agent.ts'
import type {RegisteredClient} from '../../auth/authorization-server/testing/registered-client.ts'
import {connectMcpClient} from './connect-mcp-client.ts'

interface AgentOverMcp {
  readonly app: FastifyInstance
  readonly client: RegisteredClient
  readonly mcp: Client
}

// 'per-file' shares one app across the spec file: each test makes its own
// Ideas and Problems and expects others in the database. 'per-test' gives
// every test an empty database.
export function connectAgentOverMcpInHooks(
  scope: 'per-file' | 'per-test',
  env: Parameters<typeof buildTestApp>[0] = {}
): AgentOverMcp {
  let app: FastifyInstance | undefined
  let connection: AgentOverMcp | undefined
  const [before, after] =
    scope === 'per-file' ? [beforeAll, afterAll] : [beforeEach, afterEach]

  before(async () => {
    app = buildTestApp(env)
    const {client, accessToken} = await connectAgent(app)
    connection = {app, client, mcp: await connectMcpClient(app, accessToken)}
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
    get app() {
      return readConnection().app
    },
    get client() {
      return readConnection().client
    },
    get mcp() {
      return readConnection().mcp
    }
  }
}
