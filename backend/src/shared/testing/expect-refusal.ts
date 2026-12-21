import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {LightMyRequestResponse} from 'fastify'
import {expect} from 'vitest'

export function expectRefusal(
  response: LightMyRequestResponse,
  status: number,
  title: string
): void {
  expect(response.statusCode).toBe(status)
  expect(problemDetailsSchema.parse(response.json())).toMatchObject({title})
}
