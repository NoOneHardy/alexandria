import type {FastifyInstance} from 'fastify'
import {registerClient} from './register-client.ts'
import type {RegisteredClient} from './registered-client.ts'

// Registers Claude unless the test names other metadata, which then stands
// alone.
export async function registerAgent(
  app: FastifyInstance,
  metadata: Record<string, unknown> = {
    client_name: 'Claude',
    redirect_uris: ['https://claude.ai/api/mcp/auth_callback']
  }
): Promise<RegisteredClient> {
  const response = await registerClient(app, metadata)
  if (response.statusCode !== 201) {
    throw new Error(`The registration endpoint answered ${response.body}`)
  }
  return response.json()
}
