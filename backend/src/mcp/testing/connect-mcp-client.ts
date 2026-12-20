import {
  Client,
  StreamableHTTPClientTransport
} from '@modelcontextprotocol/client'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {TEST_ORIGIN} from '../../shared/testing/test-origin.ts'
import {createLazyJsonSchemaValidator} from './create-lazy-json-schema-validator.ts'

export async function connectMcpClient(
  app: FastifyInstance,
  accessToken: string | undefined
): Promise<Client> {
  const transport = new StreamableHTTPClientTransport(
    new URL(`${TEST_ORIGIN}/mcp`),
    {
      ...(accessToken === undefined
        ? {}
        : {authProvider: {token: () => Promise.resolve(accessToken)}}),
      fetch: async (url, init) => {
        const request = new Request(url, init)
        const target = new URL(request.url)
        const response = await app.inject({
          method: request.method as 'POST',
          url: target.pathname + target.search,
          headers: Object.fromEntries(request.headers),
          ...(request.body === null
            ? {}
            : {payload: Buffer.from(await request.arrayBuffer())})
        })
        return convertToWebResponse(response)
      }
    }
  )
  const client = new Client(
    {name: 'test-agent', version: '1.0.0'},
    {jsonSchemaValidator: createLazyJsonSchemaValidator()}
  )
  await client.connect(transport)
  return client
}

function convertToWebResponse(response: LightMyRequestResponse): Response {
  const headers = new Headers()
  for (const [name, value] of Object.entries(response.headers)) {
    if (value !== undefined) {
      headers.set(name, Array.isArray(value) ? value.join(', ') : String(value))
    }
  }
  const hasBody = ![202, 204].includes(response.statusCode)
  return new Response(hasBody ? new Uint8Array(response.rawPayload) : null, {
    status: response.statusCode,
    headers
  })
}
