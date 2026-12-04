import {fakeLoginCallbackQuerySchema} from '@alexandria/common/auth'
import {
  UpstreamLoginFailedError,
  type UpstreamProvider,
} from './upstream-provider.ts'

export const fakeLoginPagePath = '/api/auth/fake/login'

/**
 * Stands in for GitHub in tests: its login page lets anyone claim any numeric
 * GitHub ID, so it must never run in production.
 */
export function createFakeUpstreamProvider(
  publicBaseUrl: string,
): UpstreamProvider {
  return {
    authorizationUrl({state}) {
      const url = new URL(publicBaseUrl + fakeLoginPagePath)
      url.searchParams.set('state', state)
      return url.href
    },
    identify({query}) {
      const result = fakeLoginCallbackQuerySchema.safeParse(query)
      if (!result.success) {
        return Promise.reject(
          new UpstreamLoginFailedError('The fake login sent no numeric ID'),
        )
      }
      const {id, name} = result.data
      return Promise.resolve({
        provider: 'github',
        subject: id,
        login: `fake-user-${id}`,
        name,
        avatarUrl: null,
      })
    },
  }
}
