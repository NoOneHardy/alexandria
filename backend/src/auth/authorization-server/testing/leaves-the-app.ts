import {TEST_ORIGIN} from '../../../shared/testing/test-origin.ts'

export function leavesTheApp(url: URL): boolean {
  return url.origin !== TEST_ORIGIN || url.pathname.startsWith('/connect/')
}
