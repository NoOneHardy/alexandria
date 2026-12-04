import type {ProblemDetails} from '@alexandria/common/problem'
import type {FastifyInstance} from 'fastify'
import {ZodError} from 'zod'
import {
  InteractionNotFoundError,
  LoginStateInvalidError,
  NotLoggedInError,
  UpstreamLoginFailedError,
} from '../modules/auth/index.ts'

/** Answers every failed request with RFC 9457 problem details. */
export function registerProblemDetails(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const problem = problemFor(error)
    if (problem.status >= 500) {
      request.log.error({err: error}, 'request failed')
    }
    return reply
      .status(problem.status)
      .type('application/problem+json')
      .send(problem)
  })
}

function problemFor(error: unknown): ProblemDetails {
  if (error instanceof NotLoggedInError) {
    return problem(401, 'Not logged in')
  }
  if (error instanceof LoginStateInvalidError) {
    return problem(400, 'Login failed', error.message)
  }
  if (error instanceof InteractionNotFoundError) {
    return problem(400, 'Authorization not found', error.message)
  }
  if (error instanceof UpstreamLoginFailedError) {
    return problem(502, 'Login failed', error.message)
  }
  if (error instanceof ZodError) {
    return problem(400, 'Bad Request', error.message)
  }
  if (isClientError(error)) {
    return problem(error.statusCode, error.message)
  }
  return problem(500, 'Internal Server Error')
}

function problem(
  status: number,
  title: string,
  detail?: string,
): ProblemDetails {
  return {
    type: 'about:blank',
    title,
    status,
    ...(detail === undefined ? {} : {detail}),
  }
}

function isClientError(
  error: unknown,
): error is {statusCode: number; message: string} {
  return (
    error instanceof Error &&
    'statusCode' in error &&
    typeof error.statusCode === 'number' &&
    error.statusCode >= 400 &&
    error.statusCode < 500
  )
}
