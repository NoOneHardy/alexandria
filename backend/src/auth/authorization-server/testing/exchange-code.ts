import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import type {RegisteredClient} from './registered-client.ts'

export async function exchangeCode(
  app: FastifyInstance,
  client: RegisteredClient,
  code: string,
  codeVerifier: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/oauth/token',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    payload: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: client.redirect_uris[0] ?? '',
      code_verifier: codeVerifier,
      client_id: client.client_id
    }).toString()
  })
}
