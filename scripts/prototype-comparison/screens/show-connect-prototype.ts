import type {Page} from '@playwright/test'

type PrototypeScreen =
  | 'login'
  | 'notallowed'
  | 'waiting'
  | 'consent'
  | 'leaving'
  | 'done'
  | 'expired'
  | 'unreachable'
  | 'broken'

/** Shows a screen of "Log in and connect" and stops it from going on alone. */
export async function showConnectPrototype(
  page: Page,
  screen: PrototypeScreen,
  state: Readonly<Record<string, string | boolean>> = {},
  afterwards = ''
): Promise<void> {
  // The prototype's own state and functions are no properties of the window, so
  // only a script in a string reaches them.
  await page.evaluate(`
    Object.assign(S, ${JSON.stringify(state)})
    history.replaceState(null, '', '#/${screen}')
    render(false)
    clearTimeout(timer)
    ${afterwards}
  `)
}
