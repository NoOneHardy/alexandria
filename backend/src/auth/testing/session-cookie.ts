import type {LightMyRequestResponse} from 'fastify'

export function sessionCookie(response: LightMyRequestResponse): {
  alexandria_session: string
} {
  const cookie = response.cookies.find(
    ({name}) => name === 'alexandria_session'
  )
  if (cookie === undefined) {
    throw new Error('The response set no session cookie')
  }
  return {alexandria_session: cookie.value}
}
