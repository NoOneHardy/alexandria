import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import type {RegisteredClient} from './registered-client.ts'

export async function revokeToken(
  app: FastifyInstance,
  client: RegisteredClient,
  token: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/oauth/revoke',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    payload: new URLSearchParams({
      token,
      client_id: client.client_id
    }).toString()
  })
}
