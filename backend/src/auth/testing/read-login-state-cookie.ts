import type {LightMyRequestResponse} from 'fastify'

export function readLoginStateCookie(response: LightMyRequestResponse): {
  alexandria_login_state: string
} {
  const cookie = response.cookies.find(
    ({name}) => name === 'alexandria_login_state'
  )
  if (cookie === undefined) {
    throw new Error('The response set no login state cookie')
  }
  return {alexandria_login_state: cookie.value}
}
