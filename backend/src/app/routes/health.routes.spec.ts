import {healthResponseSchema} from '@alexandria/common/health-response-schema'
import {describe, expect, it} from 'vitest'
import {buildTestApp} from '../testing/build-test-app.ts'

describe('GET /api/health', () => {
  it('reports a healthy backend in the shape of the health contract', async () => {
    const app = buildTestApp()

    const response = await app.inject({method: 'GET', url: '/api/health'})

    expect(response.statusCode).toBe(200)
    expect(healthResponseSchema.parse(response.json())).toEqual({
      status: 'ok'
    })
    await app.close()
  })
})
