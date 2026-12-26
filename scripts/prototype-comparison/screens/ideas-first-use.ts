import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const buildFigureParts = (
  stage: string,
  position: 'first' | 'last'
): ComparedPart[] => [
  {
    name: `Drawing of ${stage}`,
    ...findOnBothSides((page) =>
      page.locator('figure')[position]().locator('svg')
    ),
    alongside: 'Drawings'
  },
  {
    name: `Name of ${stage}`,
    app: (page) => page.locator('figure')[position]().locator('.stage-name'),
    prototype: (page) => page.locator('figure')[position]().locator('b'),
    alongside: 'Drawings'
  },
  {
    name: `Form of ${stage}`,
    app: (page) => page.locator('figure')[position]().locator('.form-name'),
    prototype: (page) => page.locator('figure')[position]().locator('small'),
    below: `Name of ${stage}`,
    onlyOn: 'desktop'
  }
]

/** The invitation to capture the first Idea. */
export const ideasFirstUseScreen: ComparedScreen = {
  name: 'ideas-first-use',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await page.route('**/api/ideas', (route) => route.fulfill({json: []}))
    await page.reload()
    await page.locator('.first-use').waitFor()
  },
  prototypeAddress: '#/',
  preparePrototype: (page) =>
    showPrototypeState(page, 'First use, no Ideas yet'),
  parts: [
    {
      name: 'Card',
      app: '.first-use',
      prototype: '.lead',
      below: 'window'
    },
    {name: 'Drawings', ...findOnBothSides('.growth'), alongside: 'Card'},
    ...buildFigureParts('Spark', 'first'),
    {
      name: 'Arrow',
      app: '.growth .arrow svg',
      prototype: '.growth > svg',
      alongside: 'Drawings'
    },
    ...buildFigureParts('Ready', 'last'),
    {
      name: 'Title',
      ...findOnBothSides((page) => page.getByRole('heading', {level: 1})),
      alongside: 'Card'
    },
    {
      name: 'Text',
      app: '.invitation p',
      prototype: '.say p',
      below: 'Title'
    },
    {
      name: 'Capture an Idea',
      ...findOnBothSides((page) =>
        page
          .getByRole('main')
          .getByRole('button', {name: 'Capture an Idea', exact: true})
      ),
      below: 'Text'
    }
  ]
}
