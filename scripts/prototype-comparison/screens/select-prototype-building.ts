import type {Page} from '@playwright/test'

interface Point {
  x: number
  y: number
}

interface PrototypeTestHook {
  __at: (ideaId: string) => Point
  __pins: () => (Point & {title: string})[]
}

/** Presses the pin of a Building, or the Building itself when it has none. */
export async function selectPrototypeBuilding(
  page: Page,
  {ideaId, title}: {ideaId: string; title: string}
): Promise<void> {
  await page.waitForFunction(() => '__at' in window)
  // Its signs would lie over the Buildings, and its timeline, which #520 builds,
  // moves the card up on the phone.
  await page.addStyleTag({content: '.vsigns, .vtime { display: none }'})
  const {x, y} = await page.evaluate(
    (sought) => {
      const hook = window as unknown as PrototypeTestHook
      const pin = hook.__pins().find((shown) => shown.title === sought.title)
      return pin ?? hook.__at(sought.ideaId)
    },
    {ideaId, title}
  )
  await page.mouse.click(x, y)
  await page
    .locator('.vcard')
    .getByRole('heading', {name: title, exact: true})
    .waitFor()
}
