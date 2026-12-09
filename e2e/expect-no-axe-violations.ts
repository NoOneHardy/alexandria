import AxeBuilder from '@axe-core/playwright'
import {expect, type Page} from '@playwright/test'

export async function expectNoAxeViolations(page: Page): Promise<void> {
  const {violations} = await new AxeBuilder({page})
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    violations.map(({id, nodes}) => ({
      id,
      targets: nodes.map(({target}) => target.join(' '))
    }))
  ).toEqual([])
}
