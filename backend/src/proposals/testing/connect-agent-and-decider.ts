import {type Account, accountSchema} from '@alexandria/common/account-schema'
import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgent} from '../../auth/authorization-server/testing/connect-agent.ts'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {connectMcpClient} from '../../mcp/testing/connect-mcp-client.ts'

/** Ada's Agent proposes over `mcp`, and Grace decides with `cookies`. */
export async function connectAgentAndDecider(): Promise<{
  app: FastifyInstance
  mcp: Client
  cookies: Record<string, string>
  grace: Account
}> {
  const app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
  const {accessToken} = await connectAgent(app, {
    accountId: '1',
    displayName: 'Ada Lovelace'
  })
  const mcp = await connectMcpClient(app, accessToken)
  const cookies = readSessionCookie(
    await logInThroughFake(app, {id: '2', name: 'Grace Hopper'})
  )
  const grace = accountSchema.parse(
    (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
  )
  return {app, mcp, cookies, grace}
}
