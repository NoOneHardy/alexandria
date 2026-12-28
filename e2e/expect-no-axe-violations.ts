import {expect, type Page} from '@playwright/test'
import axe from 'axe-core'

const ALL_RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

// The only rules among them that read colours. Apart from the label and the icon
// of the button that switches it, the mode changes only colours, all of them with
// `color-scheme`, so the other rules find the same in both.
const COLOR_RULES = ['color-contrast', 'link-in-text-block']

/** Scans the page as it stands, in the dark and in the light mode. */
export async function expectNoAxeViolations(page: Page): Promise<void> {
  if (!(await page.evaluate(() => 'axe' in window))) {
    await page.evaluate(axe.source)
  }
  const violations = await page.evaluate(
    async ({allRules, colorRules}) => {
      // What the last press changed is on the page once a frame was drawn.
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      })
      const {axe: injectedAxe} = window as unknown as {axe: typeof axe}
      const {style} = document.documentElement
      const shownMode = style.colorScheme
      const found = []
      try {
        for (const [mode, runOnly] of [
          ['dark', allRules],
          ['light', colorRules]
        ] as const) {
          style.colorScheme = mode
          const {violations} = await injectedAxe.run(document, {
            runOnly: [...runOnly],
            resultTypes: ['violations']
          })
          for (const {id, nodes} of violations) {
            found.push({
              mode,
              id,
              targets: nodes.map(({target}) => target.join(' '))
            })
          }
        }
      } finally {
        style.colorScheme = shownMode
      }
      return found
    },
    {allRules: ALL_RULES, colorRules: COLOR_RULES}
  )
  expect(violations).toEqual([])
}
