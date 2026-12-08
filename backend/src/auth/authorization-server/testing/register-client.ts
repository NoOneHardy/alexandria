import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export async function registerClient(
  app: FastifyInstance,
  metadata: Record<string, unknown>
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/oauth/register',
    payload: {token_endpoint_auth_method: 'none', ...metadata}
  })
}
