import {fakeLoginCallbackQuerySchema} from '@alexandria/common/fake-login-callback-query-schema'
import {UpstreamLoginFailedError} from './errors/upstream-login-failed.error.ts'
import {FAKE_LOGIN_PAGE_PATH} from './fake-login-page-path.ts'
import type {UpstreamProvider} from './models/upstream-provider.ts'

/**
 * Stands in for GitHub in tests: its login page lets anyone claim any numeric
 * GitHub ID, so it must never run in production.
 */
export function createFakeUpstreamProvider(
  publicBaseUrl: string
): UpstreamProvider {
  return {
    buildAuthorizationUrl({state}) {
      const url = new URL(publicBaseUrl + FAKE_LOGIN_PAGE_PATH)
      url.searchParams.set('state', state)
      return url.href
    },
    identify({query}) {
      const result = fakeLoginCallbackQuerySchema.safeParse(query)
      if (!result.success) {
        return Promise.reject(
          new UpstreamLoginFailedError('The fake login sent no numeric ID')
        )
      }
      const {id, name} = result.data
      return Promise.resolve({
        provider: 'github',
        subject: id,
        login: `fake-user-${id}`,
        name,
        avatarUrl: null
      })
    }
  }
}
