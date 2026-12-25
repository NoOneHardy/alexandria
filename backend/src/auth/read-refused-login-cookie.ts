import {
  type RefusedLogin,
  refusedLoginSchema
} from '@alexandria/common/refused-login-schema'
import type {FastifyRequest} from 'fastify'
import {REFUSED_LOGIN_COOKIE_NAME} from './refused-login-cookie-name.ts'

export function readRefusedLoginCookie(
  request: FastifyRequest
): RefusedLogin | null {
  const cookie = request.cookies[REFUSED_LOGIN_COOKIE_NAME]
  const unsigned = cookie === undefined ? null : request.unsignCookie(cookie)
  return unsigned?.valid === true
    ? refusedLoginSchema.parse(JSON.parse(unsigned.value))
    : null
}
