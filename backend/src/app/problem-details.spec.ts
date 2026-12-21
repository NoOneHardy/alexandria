import type {LightMyRequestResponse} from 'fastify'
import {describe, expect, it} from 'vitest'
import * as ideas from '../ideas/index.ts'
import * as problems from '../problems/index.ts'
import * as proposals from '../proposals/index.ts'
import {buildTestApp} from './testing/build-test-app.ts'

type ErrorClass = new (...args: never[]) => Error

const DOMAIN_ERRORS = [ideas, problems, proposals].flatMap((module) =>
  Object.entries(module).filter((entry): entry is [string, ErrorClass] =>
    // A class that extends Error has Error in its own prototype chain.
    Object.prototype.isPrototypeOf.call(Error, entry[1])
  )
)

describe('problem details', () => {
  it('finds the errors of the domain modules', () => {
    expect(DOMAIN_ERRORS.map(([name]) => name)).toContain('IdeaNotFoundError')
  })

  it('answers an error with no mapping with a 500', async () => {
    const response = await injectThrown(new Error('boom'))

    expect(response.statusCode).toBe(500)
  })

  // Skipping the constructor leaves out the `statusCode`, so an error with no
  // mapping of its own falls through to the 500 instead of the generic 4xx one.
  it.each(DOMAIN_ERRORS)('maps %s to a client error', async (_, error) => {
    const response = await injectThrown(
      Object.create(error.prototype as object) as Error
    )

    expect(response.statusCode).toBeLessThan(500)
  })
})

async function injectThrown(error: Error): Promise<LightMyRequestResponse> {
  const app = buildTestApp()
  // Outside `/api`, so no login stands in front of it.
  app.get('/thrown-error', () => {
    throw error
  })
  const response = await app.inject({method: 'GET', url: '/thrown-error'})
  await app.close()
  return response
}
