import {expect, type Page} from '@playwright/test'
import {test} from './test.ts'
import {waitForDrawnFrame} from './wait-for-drawn-frame.ts'
import {answerConnectRequest} from './answer-connect-request.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {e2eOrigin} from './e2e-origin.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {keepAgentFromAnswering} from './keep-agent-from-answering.ts'
import {logInThroughFake} from './log-in.ts'
import {submitLoginForm} from './submit-login-form.ts'
import {openRequestWithWrongReturnAddress} from './open-request-with-wrong-return-address.ts'

const NARROWEST_PHONE = {width: 320, height: 640}
const LONG_AGENT_NAME =
  'Donaudampfschifffahrtsgesellschaftskapitän Research Companion for Idea Collections (Preview)'
const NO_LONGER_OPEN =
  'It lasts 10 minutes and only works in the browser where it was started. Nothing has been connected. Start again from the Agent, in this browser.'

function getHeading(page: Page, name: string) {
  return page.getByRole('heading', {name, exact: true})
}

async function openConsent(
  page: Page,
  url: string,
  heading = 'Connect E2E Agent?'
): Promise<void> {
  await page.goto(url)
  await logInThroughFake(page)
  await expect(getHeading(page, heading)).toBeVisible()
}

for (const {pointer, press} of [
  {
    pointer: 'the mouse',
    press: async (page: Page, {x, y}: {x: number; y: number}) => {
      await page.mouse.move(x, y)
      await page.mouse.down()
      return () => page.mouse.up()
    }
  },
  {
    pointer: 'a finger',
    press: async (page: Page, place: {x: number; y: number}) => {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [place]
      })
      return async () => {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: []
        })
      }
    }
  }
]) {
  test.describe(`with ${pointer}`, () => {
    test.use({hasTouch: pointer === 'a finger'})

    test('a press on the login button counts, although the Agent is named above it in the meantime', async ({
      page,
      request
    }) => {
      const answerAllowed = Promise.withResolvers<undefined>()
      await page.goto((await createAuthorizationRequest(request)).url)
      const named = page.getByText('Log in first, then you decide.', {
        exact: false
      })
      await expect(named).toBeVisible()
      await page.route('**/api/interaction', async (route) => {
        await answerAllowed.promise
        await route.continue()
      })
      await page.reload()
      const logIn = page.getByRole('link', {
        name: 'Log in with GitHub',
        exact: true
      })
      await expect(logIn).toBeVisible()
      const box = await logIn.boundingBox()
      if (box === null) throw new Error('The login button is not on the page')
      const release = await press(page, {
        x: box.x + box.width / 2,
        y: box.y + 4
      })
      const answered = page.waitForResponse('**/api/interaction')
      answerAllowed.resolve(undefined)
      await (await answered).finished()
      await waitForDrawnFrame(page)
      await expect(named).toBeHidden()
      await release()

      await expect(page).toHaveURL(
        ({pathname}) => pathname === '/api/auth/fake/login'
      )
    })
  })
}

test('a person who isn’t logged in sees which Agent waits before going to GitHub', async ({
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

  await expect(getHeading(page, 'Log in to Alexandria')).toBeVisible()
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fconnect%2F/)
  await expect(
    page.getByText(
      'An Agent that calls itself “Example Agent” wants to connect, from example.co.uk. Log in first, then you decide.',
      {exact: true}
    )
  ).toBeVisible()

  await logInThroughFake(page)

  await expect(getHeading(page, 'Connect Example Agent?')).toBeVisible()
})

test('the login page marks a waiting Agent whose name doesn’t fit its address, and one without a name', async ({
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

  const misfit = page.getByText(
    'An Agent that calls itself “Claude” wants to connect, from login-helper.example. That doesn’t fit the name. Log in first, then you decide.',
    {exact: true}
  )
  await expect(misfit).toBeVisible()
  // Rust, as DESIGN.md names it for the light mode.
  await expect(misfit.locator('..')).toHaveCSS(
    'box-shadow',
    /^rgb\(161, 74, 18\)/
  )

  await page.goto(
    (await createAuthorizationRequest(request, {agentName: null})).url
  )

  await expect(
    page.getByText(
      'An Agent without a name wants to connect, from this device. Log in first, then you decide.',
      {exact: true}
    )
  ).toBeVisible()
})

test('an Agent keeps waiting when the person cancels at GitHub', async ({
  page,
  request
}) => {
  await page.goto((await createAuthorizationRequest(request)).url)
  await expect(getHeading(page, 'Log in to Alexandria')).toBeVisible()
  const {searchParams} = new URL(page.url())

  // What the callback leads to after a cancelled login.
  await page.goto(
    `/login?reason=cancelled&returnTo=${encodeURIComponent(searchParams.get('returnTo') ?? '')}`
  )

  await expect(page.getByRole('status')).toHaveText(
    'You cancelled at GitHub. Nothing has changed.'
  )
  await expect(
    page.getByText(
      'An Agent that calls itself “E2E Agent” wants to connect, from this device. Log in first, then you decide.',
      {exact: true}
    )
  ).toBeVisible()
  await logInThroughFake(page)
  await expect(getHeading(page, 'Connect E2E Agent?')).toBeVisible()
})

test('the login page says so when login and request both ran out, and then leads into the app', async ({
  page
}) => {
  await page.goto('/login?reason=too-late&returnTo=%2Fconnect%2Flong-gone')

  await expect(page.getByRole('alert')).toHaveText(
    'That login took longer than 10 minutes, and the Agent’s request has run out too. Log in, then start again from the Agent.'
  )
  await page
    .getByRole('link', {name: 'Try again with GitHub', exact: true})
    .click()
  await submitLoginForm(page)
  await expect(page).toHaveURL(/\/(village|ideas)$/)
})

test('the login page names the Agent it showed waiting when login and request both ran out', async ({
  page,
  request
}) => {
  await page.goto((await createAuthorizationRequest(request)).url)
  await expect(
    page.getByText(
      'An Agent that calls itself “E2E Agent” wants to connect, from this device. Log in first, then you decide.',
      {exact: true}
    )
  ).toBeVisible()
  const {searchParams} = new URL(page.url())
  await page.route('**/api/interaction', (route) =>
    route.fulfill({status: 400, json: {}})
  )

  await page.goto(
    `/login?reason=too-late&returnTo=${encodeURIComponent(searchParams.get('returnTo') ?? '')}`
  )

  await expect(page.getByRole('alert')).toHaveText(
    'That login took longer than 10 minutes, and the request from “E2E Agent” has run out too. Log in, then start again from the Agent.'
  )
})

test('after the answer the page says where the browser is going, and offers to continue when that takes long', async ({
  page,
  request
}) => {
  await openConsent(page, (await createAuthorizationRequest(request)).url)
  await keepAgentFromAnswering(page)

  await page
    .getByRole('button', {name: 'Connect E2E Agent', exact: true})
    .click()

  await expect(getHeading(page, 'You allowed “E2E Agent”')).toBeVisible()
  await expect(page.getByRole('status')).toHaveText(
    'Going back to this device …'
  )
  await expect(
    page.getByRole('button', {name: 'Continue to the Agent', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('link', {name: 'Open Alexandria', exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
})

test('an answer that is saved stays when the way back fails, and only going back is tried again', async ({
  page,
  request
}) => {
  await openConsent(page, (await createAuthorizationRequest(request)).url)
  await page.route('**/oauth/authorize/*', (route) => route.abort())

  await page
    .getByRole('button', {name: 'Connect E2E Agent', exact: true})
    .click()

  await expect(getHeading(page, 'Your answer is saved')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText(
    'You allowed “E2E Agent”, but the way back to this device couldn’t be opened. Check your connection and try again.'
  )
  await expect(
    page.getByRole('button', {name: 'Don’t connect', exact: true})
  ).toHaveCount(0)
  await expectNoSidewaysScroll(page)
  await page.unroute('**/oauth/authorize/*')
  const callback = await answerConnectRequest(page, 'Try again')

  expect(callback.search).toMatch(/^\?code=[^&]+&state=e2e/)
})

test('a refusal is shown as one even when the Agent’s address holds a code', async ({
  page,
  request
}) => {
  await openConsent(
    page,
    (
      await createAuthorizationRequest(request, {
        redirectUri: `${e2eOrigin}/e2e-agent-callback?code=1`
      })
    ).url
  )
  await keepAgentFromAnswering(page)

  await page.getByRole('button', {name: 'Don’t connect', exact: true}).click()

  await expect(getHeading(page, '“E2E Agent” was not connected')).toBeVisible()
})

test('what is said aloud for screen readers takes no room on the page', async ({
  page
}) => {
  const announcer = page.locator('.cdk-live-announcer-element')
  await page.goto('/')
  await logInThroughFake(page, {id: '20514', name: 'Mallory'})
  await page.getByRole('button', {name: 'Copy ID', exact: true}).click()
  await expect(announcer).toHaveText('Copied')
  await expect(announcer).toHaveCSS('position', 'absolute')
  await expect(announcer).toHaveCSS('width', '1px')
  await expect(announcer).toHaveCSS('height', '1px')

  await page.goto('/oauth/authorize?client_id=long-removed')
  await page.getByRole('button', {name: 'Copy details', exact: true}).click()
  await expect(announcer).toHaveText('Copied')
  await expect(announcer).toHaveCSS('position', 'absolute')
  await expect(announcer).toHaveCSS('width', '1px')
  await expect(announcer).toHaveCSS('height', '1px')
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollHeight <=
        document.documentElement.clientHeight
    )
  ).toBe(true)
})

test('after a refusal the page says that the Agent was not connected', async ({
  page,
  request
}) => {
  await openConsent(page, (await createAuthorizationRequest(request)).url)
  await keepAgentFromAnswering(page)

  await page.getByRole('button', {name: 'Don’t connect', exact: true}).click()

  await expect(getHeading(page, '“E2E Agent” was not connected')).toBeVisible()
})

test('a Connect Request opened again after the answer says what was answered', async ({
  page,
  request
}) => {
  await openConsent(page, (await createAuthorizationRequest(request)).url)
  const consentUrl = page.url()
  await answerConnectRequest(page, 'Don’t connect')
  // Until the app has redirected away from the callback, its navigation can
  // interrupt the next one.
  await page.waitForURL(({pathname}) =>
    ['/village', '/ideas'].includes(pathname)
  )

  await page.goto(consentUrl)

  await expect(
    getHeading(page, 'You already answered this request')
  ).toBeVisible()
  await expect(
    page.getByText(
      'You didn’t connect “E2E Agent”. To connect it after all, start again from the Agent.',
      {exact: true}
    )
  ).toBeVisible()
  await page.getByRole('link', {name: 'Open Alexandria', exact: true}).click()
  await expect(page).toHaveURL(/\/(village|ideas)$/)
})

test('an Agent that is already connected goes back without a second question', async ({
  page,
  request,
  context
}) => {
  const first = await createAuthorizationRequest(request)
  await openConsent(page, first.url)
  await answerConnectRequest(page, 'Connect E2E Agent')
  await page.waitForURL(({pathname}) =>
    ['/village', '/ideas'].includes(pathname)
  )
  // Only the login to Alexandria stays, as on a later day.
  const cookies = await context.cookies()
  // eslint-disable-next-line no-restricted-syntax -- the login to Alexandria comes back in the next line
  await context.clearCookies()
  await context.addCookies(cookies.filter(({name}) => !name.startsWith('_')))
  await keepAgentFromAnswering(page)

  await page.goto(
    (await createAuthorizationRequest(request, {clientId: first.clientId})).url
  )

  await expect(
    getHeading(page, '“E2E Agent” is already connected')
  ).toBeVisible()
  await expect(page.getByRole('status')).toHaveText(
    'Going back to this device …'
  )
})

test('an app with a link of its own leaves a tab that offers the link again', async ({
  page,
  request
}) => {
  await openConsent(
    page,
    (
      await createAuthorizationRequest(request, {
        agentName: 'Fernschreiber',
        redirectUri: 'com.example.fernschreiber:/connected'
      })
    ).url,
    'Connect Fernschreiber?'
  )

  await page
    .getByRole('button', {name: 'Connect Fernschreiber', exact: true})
    .click()

  await expect(getHeading(page, 'You allowed “Fernschreiber”')).toBeVisible()
  await expect(
    page.getByText(
      'The app should be open again and finish connecting there. You can close this tab.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    page.getByText(
      'Did it not open? Open it again, or start again from the Agent.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Open Fernschreiber again', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('link', {name: 'Open Alexandria', exact: true})
  ).toBeVisible()
})

test('a Connect Request that is not open says how long one lasts', async ({
  page
}) => {
  await page.goto('/connect/long-gone')

  await expect(
    getHeading(page, 'This Connect Request is no longer open')
  ).toBeVisible()
  await expect(page.getByText(NO_LONGER_OPEN, {exact: true})).toBeVisible()
  await expect(
    page.getByRole('link', {name: 'Open Alexandria', exact: true})
  ).toBeVisible()
})

test('a Connect Request that runs out on the consent screen names the Agent', async ({
  page,
  request
}) => {
  await openConsent(page, (await createAuthorizationRequest(request)).url)
  // What the server answers once the 10 minutes are over.
  await page.route('**/connect/*/api/**', (route) =>
    route.fulfill({
      status: 400,
      contentType: 'application/problem+json',
      json: {title: 'Authorization not found', status: 400}
    })
  )

  await page
    .getByRole('button', {name: 'Connect E2E Agent', exact: true})
    .click()

  await expect(
    getHeading(page, 'This Connect Request is no longer open')
  ).toBeVisible()
  await expect(
    page.getByText(
      '“E2E Agent” waited longer than 10 minutes for your answer. Nothing has been connected. Start again from the Agent.',
      {exact: true}
    )
  ).toBeVisible()
})

test('a Connect Request that can’t be fetched says so and opens on a second try', async ({
  page,
  request
}) => {
  await openConsent(page, (await createAuthorizationRequest(request)).url)
  await page.route('**/api/interaction', (route) => route.abort())

  await page.reload()

  await expect(getHeading(page, 'Alexandria doesn’t answer')).toBeVisible()
  await expect(
    page.getByText(
      'The Connect Request couldn’t be opened. Nothing has been connected.',
      {exact: true}
    )
  ).toBeVisible()
  await page.unroute('**/api/interaction')
  await page.getByRole('button', {name: 'Try again', exact: true}).click()
  await expect(getHeading(page, 'Connect E2E Agent?')).toBeVisible()
})

test('an unknown Agent gets a page that says what to do and copies the details', async ({
  page
}) => {
  await page.goto(
    '/oauth/authorize?client_id=long-removed&response_type=code&redirect_uri=https%3A%2F%2Fclaude.ai%2Fcallback&state=state-of-the-agent'
  )

  await expect(page).toHaveURL('/broken-request')
  await expect(
    getHeading(page, 'The Agent’s request doesn’t work')
  ).toBeVisible()
  await expect(
    page.getByText(
      'Alexandria doesn’t know this Agent. It may have been registered before and been removed since. Nothing has been connected.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    page.getByText(
      'What you can do: remove Alexandria from the Agent’s connections and add it again. If that doesn’t help, paste the details into the Agent.',
      {exact: true}
    )
  ).toBeVisible()
  await page.getByText('Technical details', {exact: true}).click()
  await expect(page.getByText('invalid_client', {exact: true})).toBeVisible()
  await expect(page.getByText('not known', {exact: true})).toBeVisible()
  await expect(page.locator('body')).not.toContainText('long-removed')
  await expect(page.locator('body')).not.toContainText('state-of-the-agent')

  await page.getByRole('button', {name: 'Copy details', exact: true}).click()
  await expect(
    page.getByRole('button', {name: 'Copied', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Copy details', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('link', {name: 'Open Alexandria', exact: true})
  ).toBeVisible()
})

test('a wrong return address is shown as text, never as a link, and markup from the Agent stays text', async ({
  page,
  request
}) => {
  const markup = '<img src=x onerror=alert(1)>'
  const address = 'https://evil.example/"><script>alert(1)</script>'
  let dialogs = 0
  page.on('dialog', () => {
    dialogs += 1
  })

  await openRequestWithWrongReturnAddress(
    page,
    request,
    markup,
    `${address}?code=secret-of-the-agent`
  )

  await expect(page).toHaveURL('/broken-request')
  await expect(
    page.getByText(
      `“${markup}” wants to send you back to an address it didn’t register. Nothing has been connected.`,
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    page.getByText('Address it asked for', {exact: true})
  ).toBeVisible()
  // It also stands in the closed technical details.
  await expect(
    page.locator('strong').getByText(address, {exact: true})
  ).toBeVisible()
  await expect(
    page.getByText(
      `The Agent chose the name “${markup}” itself. Alexandria can’t check it.`,
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    page.getByText(
      'What you can do: if you started this yourself, paste the details into the Agent. If you came here through a link, close this tab.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(page.locator('main img, main script')).toHaveCount(0)
  await expect(page.locator('main a')).toHaveCount(1)
  await expect(page.locator('main a')).toHaveText('Open Alexandria')
  await expect(page.locator('body')).not.toContainText('secret-of-the-agent')
  expect(dialogs).toBe(0)
})

test('the page for a broken request takes nothing from its address', async ({
  page
}) => {
  await page.goto('/broken-request?error=Call%20555&agentName=Claude')

  await expect(
    page.getByText(
      'Alexandria no longer knows what went wrong. Nothing has been connected. Start again from the Agent.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(page.locator('body')).not.toContainText('Call 555')
  await expect(page.locator('body')).not.toContainText('Claude')
})

test('nothing scrolls sideways on the narrowest phone at any end of a Connect Request', async ({
  page,
  request
}) => {
  await page.setViewportSize(NARROWEST_PHONE)
  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: LONG_AGENT_NAME,
        redirectUri:
          'https://a-very-long-subdomain-name.of-some-other-quite-long-domain-name-indeed.example/callback'
      })
    ).url
  )
  await expect(
    page.getByText(
      `An Agent that calls itself “${LONG_AGENT_NAME}” wants to connect, from of-some-other-quite-long-domain-name-indeed.example. That doesn’t fit the name. Log in first, then you decide.`,
      {exact: true}
    )
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await page.goto('/connect/long-gone')
  await expect(page.getByText(NO_LONGER_OPEN, {exact: true})).toBeVisible()
  await expectNoSidewaysScroll(page)

  await openRequestWithWrongReturnAddress(
    page,
    request,
    LONG_AGENT_NAME,
    `https://evil.example/${'a-long-path/'.repeat(12)}`
  )
  await expect(
    page.getByText('Address it asked for', {exact: true})
  ).toBeVisible()
  await page.getByText('Technical details', {exact: true}).click()
  await expectNoSidewaysScroll(page)

  await page.goto(
    (
      await createAuthorizationRequest(request, {
        agentName: LONG_AGENT_NAME,
        redirectUri: 'com.example.fernschreiber:/connected'
      })
    ).url
  )
  await logInThroughFake(page)
  await page
    .getByRole('button', {name: 'Connect this Agent', exact: true})
    .click()
  await expect(
    getHeading(page, `You allowed “${LONG_AGENT_NAME}”`)
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Open the app again', exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
})
