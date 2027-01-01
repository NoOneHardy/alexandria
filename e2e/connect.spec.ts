import {expect, type Page} from '@playwright/test'
import {test} from './test.ts'
import {answerConnectRequest} from './answer-connect-request.ts'
import {e2eOrigin} from './e2e-origin.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {fetchAccessToken} from './fetch-access-token.ts'
import {logInThroughFake} from './log-in.ts'

const LONG_AGENT_NAME =
  'Donaudampfschifffahrtsgesellschaftskapitän Research Companion for Idea Collections (Preview)'
// As long as a name on the button may be.
const ONE_LONG_WORD_AGENT_NAME = 'Donaudampfschifffahrtsge'
const ANSWER_NOT_SENT =
  'Your answer couldn’t be sent. Check your connection and answer again.'

function getConnectButton(page: Page, name = 'Connect E2E Agent') {
  return page.getByRole('button', {name, exact: true})
}

function getRefuseButton(page: Page) {
  return page.getByRole('button', {name: 'Don’t connect', exact: true})
}

test('a person logs in and connects an Agent, which then gets its token', async ({
  page,
  request
}) => {
  const authorization = await createAuthorizationRequest(request)
  await page.goto(authorization.url)

  await expect(
    page.getByText(
      'An Agent that calls itself “E2E Agent” wants to connect, from this device. Log in first, then you decide.',
      {exact: true}
    )
  ).toBeVisible()
  await logInThroughFake(page)

  await expect(
    page.getByRole('heading', {name: 'Connect E2E Agent?', exact: true})
  ).toBeVisible()
  await expect(
    page.getByText(
      'The Agent chose this name itself. Alexandria can’t check it.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(page.getByText('This device', {exact: true})).toBeVisible()
  await expect(
    page.getByText(
      `You go back to a page on this device after you decide, at ${new URL(e2eOrigin).host}.`,
      {exact: true}
    )
  ).toBeVisible()
  await expect(page.getByText('Ada Lovelace', {exact: true})).toBeVisible()
  const callback = await answerConnectRequest(page, 'Connect E2E Agent')

  expect(callback.search).toMatch(/^\?code=[^&]+&state=e2e/)
  expect(await fetchAccessToken(request, authorization, callback)).not.toBe('')
})

test('a person refuses an Agent and it gets an error', async ({
  page,
  request
}) => {
  await page.goto((await createAuthorizationRequest(request)).url)
  await logInThroughFake(page)

  const callback = await answerConnectRequest(page, 'Don’t connect')

  expect(callback.searchParams.get('error')).toBe('access_denied')
})

test('the consent screen shows everything needed for the decision without scrolling on the desktop', async ({
  page,
  request
}) => {
  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: 'Example Agent',
        redirectUri: 'https://agents.example.co.uk/callback'
      })
    ).url
  )
  await logInThroughFake(page)

  await expect(page.getByText('agents.', {exact: true})).toBeVisible()
  await expect(page.getByText('example.co.uk', {exact: true})).toHaveCSS(
    'font-weight',
    '650'
  )
  await expect(
    page.getByText(
      'Check that you know this address. You go back there after you decide.',
      {exact: true}
    )
  ).toBeVisible()
  for (const text of [
    'It can read all Ideas, Problems and Proposals.',
    'Capture Ideas and add Problems',
    'Change Ideas and Problems',
    'Graduate Ideas',
    'This is final.',
    'Approve Proposals, such as a Merge',
    'Delete anything',
    'No Agent can delete an Idea or a Problem.',
    'Access stays, and you won’t be asked again.'
  ]) {
    await expect(page.getByText(text, {exact: true})).toBeInViewport({ratio: 1})
  }
  await expect(getConnectButton(page, 'Connect Example Agent')).toBeInViewport({
    ratio: 1
  })
  await expect(getRefuseButton(page)).toBeInViewport({ratio: 1})
  await expect(page.locator('#name-doubt')).toHaveCount(0)
})

test('a name that doesn’t fit the address gets a warning that doesn’t block', async ({
  page,
  request
}) => {
  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: 'Claude',
        redirectUri: 'https://claude-ai.login-helper.example/callback'
      })
    ).url
  )
  await logInThroughFake(page)

  await expect(
    page.getByText(
      'This address belongs to login-helper.example, and that doesn’t fit the name “Claude”. Connect it only if you know it.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    page.getByText('You go back there after you decide.', {exact: true})
  ).toBeVisible()
  await expect(getConnectButton(page, 'Connect Claude')).toBeEnabled()
  await expect(
    getConnectButton(page, 'Connect Claude')
  ).toHaveAccessibleDescription(/doesn’t fit the name “Claude”/)
})

test('an Agent without a name gets a warning and can still be connected', async ({
  page,
  request
}) => {
  await page.goto(
    (await createAuthorizationRequest(request, {agentName: null})).url
  )
  await logInThroughFake(page)

  await expect(
    page.getByRole('heading', {
      name: 'Connect an Agent without a name?',
      exact: true
    })
  ).toBeVisible()
  await expect(
    page.getByText(
      'This Agent gave no name. Connect it only if you started this yourself just now.',
      {exact: true}
    )
  ).toBeVisible()
  const callback = await answerConnectRequest(page, 'Connect this Agent')

  expect(callback.search).toMatch(/^\?code=[^&]+&state=e2e/)
})

test('an answer that fails to send says so and can be sent again', async ({
  page,
  request
}) => {
  // Set before the login: a route set while its redirects load can come too late
  // for the consent screen, and the answer goes through.
  await page.route('**/api/consent', (route) => route.abort())
  await page.goto((await createAuthorizationRequest(request)).url)
  await logInThroughFake(page)

  await getConnectButton(page).click()

  await expect(page.getByRole('alert')).toHaveText(ANSWER_NOT_SENT)
  await expect(
    page.getByRole('heading', {name: 'Connect E2E Agent?', exact: true})
  ).toBeVisible()
  await page.unroute('**/api/consent')
  const callback = await answerConnectRequest(page, 'Connect E2E Agent')

  expect(callback.search).toMatch(/^\?code=[^&]+&state=e2e/)
})

test('both buttons do nothing while the answer is on its way', async ({
  page,
  request
}) => {
  const answerAllowed = Promise.withResolvers<undefined>()
  let answersSent = 0
  // Set before the login, as in the test above.
  await page.route('**/api/consent', async (route) => {
    answersSent += 1
    await answerAllowed.promise
    await route.continue()
  })
  await page.goto((await createAuthorizationRequest(request)).url)
  await logInThroughFake(page)

  const answered = answerConnectRequest(page, 'Connect E2E Agent')

  await expect(
    page.getByRole('button', {name: 'Connecting …', exact: true})
  ).toBeDisabled()
  await expect(getRefuseButton(page)).toBeDisabled()
  // Forced, since a dimmed button must swallow the press.
  await getRefuseButton(page).click({force: true})
  answerAllowed.resolve(undefined)

  expect((await answered).search).toMatch(/^\?code=/)
  expect(answersSent).toBe(1)
})

test('the consent screen keeps both buttons on the desktop screen for a very long name at a long address that doesn’t fit', async ({
  page,
  request
}) => {
  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: LONG_AGENT_NAME,
        redirectUri:
          'https://a-very-long-subdomain-name.of-some-other-quite-long-domain-name-indeed.example:8443/callback'
      })
    ).url
  )
  await logInThroughFake(page)

  await expect(
    page.getByText(
      'This address belongs to of-some-other-quite-long-domain-name-indeed.example, and that doesn’t fit this Agent’s name. Connect it only if you know it.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(getConnectButton(page, 'Connect this Agent')).toBeInViewport({
    ratio: 1
  })
  await expect(getRefuseButton(page)).toBeInViewport({ratio: 1})
})

test('on the narrowest phone nothing of the consent screen is cut off when the warning repeats a name of one long word', async ({
  page,
  request
}) => {
  await page.setViewportSize({width: 320, height: 640})
  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: ONE_LONG_WORD_AGENT_NAME,
        redirectUri: 'https://agents.example.co.uk/callback'
      })
    ).url
  )
  await logInThroughFake(page)

  // With this warning the bar is too tall to stick.
  await getRefuseButton(page).scrollIntoViewIfNeeded()
  await expect(
    page.getByText(
      `This address belongs to example.co.uk, and that doesn’t fit the name “${ONE_LONG_WORD_AGENT_NAME}”. Connect it only if you know it.`,
      {exact: true}
    )
  ).toBeInViewport({ratio: 1})
  await expect(
    getConnectButton(page, `Connect ${ONE_LONG_WORD_AGENT_NAME}`)
  ).toBeInViewport({ratio: 1})
  await expect(getRefuseButton(page)).toBeInViewport({ratio: 1})
  await expectNoSidewaysScroll(page)

  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: LONG_AGENT_NAME,
        redirectUri: 'https://agents.example.co.uk/callback'
      })
    ).url
  )
  await expect(
    page.getByRole('heading', {
      name: `Connect ${LONG_AGENT_NAME}?`,
      exact: true
    })
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
})

test('on a phone the consent screen never scrolls sideways and keeps the buttons at the bottom edge', async ({
  page,
  request
}) => {
  await page.setViewportSize({width: 320, height: 640})
  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: LONG_AGENT_NAME,
        redirectUri: 'https://agents.research-companion.example/callback'
      })
    ).url
  )
  await logInThroughFake(page)

  await expect(
    page.getByRole('heading', {
      name: `Connect ${LONG_AGENT_NAME}?`,
      exact: true
    })
  ).toBeVisible()
  await expect(getConnectButton(page, 'Connect this Agent')).toBeInViewport({
    ratio: 1
  })
  await expect(getRefuseButton(page)).toBeInViewport({ratio: 1})
  await expect(
    page.getByText('Delete anything', {exact: true})
  ).not.toBeInViewport()
  await expectNoSidewaysScroll(page)

  await page.route('**/api/consent', (route) => route.abort())
  await getRefuseButton(page).click()
  await expect(page.getByRole('alert')).toHaveText(ANSWER_NOT_SENT)
  await expectNoSidewaysScroll(page)
})

test('on a phone too short for it, the bar with the buttons scrolls with the page', async ({
  page,
  request
}) => {
  await page.setViewportSize({width: 320, height: 300})
  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: 'Claude',
        redirectUri: 'https://claude-ai.login-helper.example/callback'
      })
    ).url
  )
  await logInThroughFake(page)

  await expect(
    page.getByRole('heading', {name: 'Connect Claude?', exact: true})
  ).toBeVisible()
  await expect(getConnectButton(page, 'Connect Claude')).not.toBeInViewport()
})
