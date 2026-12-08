import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function listToolsOverHttp(
  app: FastifyInstance,
  authorization?: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/mcp',
    headers: {
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
      ...(authorization === undefined ? {} : {authorization})
    },
    payload: {jsonrpc: '2.0', id: 1, method: 'tools/list'}
  })
}
