import type {Page} from '@playwright/test'
import {changeParts} from '../change-parts.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import type {Variant} from '../variant.ts'
import {ideasParts} from './ideas-parts.ts'

const filterByIdeaType = async (
  page: Page,
  size: Variant['size']
): Promise<void> => {
  if (size === 'phone') {
    await page.getByRole('button', {name: 'Filters', exact: true}).click()
  }
  const ideaType = page.getByRole('combobox', {
    name: 'Filter by Idea Type',
    exact: true
  })
  await ideaType.selectOption('Software')
  // What is focused has another outline.
  await ideaType.blur()
  await page.locator('.filters button').waitFor()
}

/** The filters while one of them narrows the list. */
export const ideasFilteredScreen: ComparedScreen = {
  name: 'ideas-filtered',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: filterByIdeaType,
  prototypeAddress: '#/',
  preparePrototype: filterByIdeaType,
  parts: [
    ...changeParts(ideasParts, {
      // The name of the group decides how much is left before the icon.
      'Menu of groups': {leaveOut: ['space beside the icon']}
    }).filter(
      ({name}) =>
        !name.startsWith('Filter by') && name !== 'Button for the filters'
    ),
    {
      name: 'Button for the filters, counting',
      alongside: 'Search',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Filters, 1 active', exact: true})
      ),
      onlyOn: 'phone'
    },
    {
      name: 'Filter that narrows the list',
      alongside: 'Search',
      ...findOnBothSides('.filters > :nth-child(1)')
    },
    {
      name: 'Filter that narrows nothing',
      alongside: 'Search',
      ...findOnBothSides('.filters > :nth-child(2)')
    },
    {
      name: 'Clear',
      alongside: 'Search',
      ...findOnBothSides('.filters button')
    }
  ]
}
