import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import type {RegisteredClient} from './registered-client.ts'

export async function refreshTokens(
  app: FastifyInstance,
  client: RegisteredClient,
  refreshToken: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/oauth/token',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    payload: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: client.client_id
    }).toString()
  })
}
