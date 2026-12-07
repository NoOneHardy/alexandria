import type {LightMyRequestResponse} from 'fastify'
import {SESSION_COOKIE_NAME} from '../session-cookie-name.ts'

export function readSessionCookie(response: LightMyRequestResponse): {
  [SESSION_COOKIE_NAME]: string
} {
  const cookie = response.cookies.find(({name}) => name === SESSION_COOKIE_NAME)
  if (cookie === undefined) {
    throw new Error('The response set no session cookie')
  }
  return {[SESSION_COOKIE_NAME]: cookie.value}
}
