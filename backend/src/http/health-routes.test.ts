import { healthResponseSchema } from '@alexandria/common/health'
import { describe, expect, it } from 'vitest'
import { buildApp } from '../app.ts'
import { parseConfig } from '../config.ts'

describe('GET /api/health', () => {
  it('reports a healthy backend in the shape of the health contract', async () => {
    const app = buildApp(parseConfig({ LOG_LEVEL: 'silent' }))

    const response = await app.inject({ method: 'GET', url: '/api/health' })

    expect(response.statusCode).toBe(200)
    expect(healthResponseSchema.parse(response.json())).toEqual({
      status: 'ok',
    })
    await app.close()
  })
})
