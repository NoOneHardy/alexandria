import type {Browser} from '../../../shared/testing/create-browser.ts'
import {answerConnectPages} from './answer-connect-pages.ts'
import {leavesTheApp} from './leaves-the-app.ts'

export async function authorizeInBrowser(
  browser: Browser,
  authorizationUrl: string,
  answers?: Parameters<typeof answerConnectPages>[2]
): ReturnType<typeof answerConnectPages> {
  const connectPage = await browser.follow(
    await browser.request(authorizationUrl),
    leavesTheApp
  )
  return answerConnectPages(browser, connectPage, answers)
}
