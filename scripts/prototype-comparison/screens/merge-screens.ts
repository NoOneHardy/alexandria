import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {addFirstOfferedIdea} from './add-first-offered-idea.ts'
import {buildMergeParts} from './build-merge-parts.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {confirmationParts} from './confirmation-parts.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const merge = {
  design: 'merge-ideas',
  appAddress: ({partsIdea}) => `${partsIdea}/merge`,
  prototypeAddress: '#/merge/idea-drip'
} satisfies Partial<ComparedScreen>

const findButton = (name: string) =>
  findOnBothSides((page: Page) => page.getByRole('button', {name, exact: true}))

const buildActionParts = (label: string): ComparedPart[] => [
  {
    name: 'Bar with the buttons',
    below: 'window',
    app: '.actions',
    prototype: '.mbar',
    onlyOn: 'phone',
    leaveOut: ['space above']
  },
  {
    name: label,
    below: 'window',
    ...findButton(label),
    leaveOut: ['space above']
  },
  {
    name: 'Cancel',
    alongside: label,
    after: label,
    ...findButton('Cancel')
  }
]

const fillIn = async (page: Page): Promise<void> => {
  await addFirstOfferedIdea(page)
  await page.getByLabel('Title', {exact: true}).fill('One list on the door')
  await page
    .getByLabel('Core Statement', {exact: true})
    .fill('A list everyone sees')
  await page.getByRole('radio', {name: 'Software', exact: true}).click()
  await page.getByRole('button', {name: /^Merge 2 Ideas/}).click()
  await page.getByRole('dialog').waitFor()
}

// The examples differ in the Idea Type that is filled in.
const chooseCreativeWork = (page: Page): Promise<void> =>
  page.getByRole('radio', {name: 'Creative Work', exact: true}).click()

const addIdeaAndChooseCreativeWork = async (page: Page): Promise<void> => {
  await addFirstOfferedIdea(page)
  await chooseCreativeWork(page)
}

const pressMergeButton = async (page: Page): Promise<void> => {
  await page.getByRole('button', {name: 'Merge Ideas …', exact: true}).click()
  await page.getByText('Choose at least one more Idea.').waitFor()
}

const getDialog = (page: Page) => page.getByRole('dialog')

/** A Merge by hand in each of its states. */
export const mergeScreens: readonly ComparedScreen[] = [
  {
    ...merge,
    name: 'merge-started',
    prepareApp: chooseCreativeWork,
    preparePrototype: chooseCreativeWork,
    parts: [...buildMergeParts(), ...buildActionParts('Merge Ideas …')]
  },
  {
    ...merge,
    name: 'merge-with-two-ideas',
    prepareApp: addIdeaAndChooseCreativeWork,
    preparePrototype: addIdeaAndChooseCreativeWork,
    parts: [...buildMergeParts(), ...buildActionParts('Merge 2 Ideas …')]
  },
  {
    ...merge,
    name: 'merge-field-errors',
    prepareApp: pressMergeButton,
    preparePrototype: pressMergeButton,
    parts: [
      {
        name: 'Search',
        below: 'window',
        ...findOnBothSides((page) =>
          page.getByRole('searchbox', {
            name: 'Search Ideas to merge',
            exact: true
          })
        ),
        leaveOut: ['space above']
      },
      {
        name: 'Error of the search',
        below: 'Search',
        ...findOnBothSides((page) =>
          page.getByText('Choose at least one more Idea.', {exact: true})
        )
      },
      {
        name: 'Title',
        below: 'window',
        ...findOnBothSides((page) => page.getByLabel('Title', {exact: true})),
        leaveOut: ['space above']
      },
      {
        name: 'Error of the Title',
        below: 'Title',
        app: 'alx-title-field .note .text',
        prototype: '.fields .hint.err',
        leaveOut: ['width']
      },
      {
        name: 'Core Statement',
        below: 'Error of the Title',
        ...findOnBothSides((page) =>
          page.getByLabel('Core Statement', {exact: true})
        )
      },
      {
        name: 'Error of the Core Statement',
        below: 'Core Statement',
        app: 'alx-core-statement-field .note .text',
        prototype: '.fields > div:nth-child(2) .hint.err',
        leaveOut: ['width']
      },
      {
        name: 'Name of the Idea Types',
        below: 'Error of the Core Statement',
        ...findOnBothSides((page) =>
          page.getByText('Idea Type', {exact: true})
        ),
        leaveOut: ['width']
      }
    ]
  },
  {
    ...merge,
    name: 'merge-confirmation',
    prepareApp: fillIn,
    preparePrototype: fillIn,
    parts: [
      ...confirmationParts.filter(({name}) =>
        ['Dialog', 'Title of the dialog'].includes(name)
      ),
      {
        name: 'What happens to the Ideas',
        below: 'Title of the dialog',
        ...findOnBothSides((page) => getDialog(page).locator('p').first()),
        leaveOut: ['height']
      },
      {
        name: 'First frozen Idea',
        below: 'What happens to the Ideas',
        app: '.frozen li',
        prototype: 'dialog[open] .flist li',
        leaveOut: ['height']
      },
      {
        name: 'Its stage',
        alongside: 'First frozen Idea',
        app: '.frozen .detail',
        prototype: 'dialog[open] .flist small',
        leaveOut: ['width', 'distance from the left', 'space above']
      },
      {
        name: 'That it is final',
        below: 'window',
        ...findOnBothSides((page) => getDialog(page).locator('p').last()),
        leaveOut: ['space above']
      },
      {name: 'Not yet', below: 'That it is final', ...findButton('Not yet')},
      {
        name: 'Merge for good',
        alongside: 'Not yet',
        after: 'Not yet',
        ...findButton('Merge for good')
      }
    ]
  },
  {
    ...merge,
    name: 'merge-not-saved',
    prepareApp: async (page) => {
      await page.route('**/api/merges', (route) => route.abort())
      await fillIn(page)
      await page
        .getByRole('button', {name: 'Merge for good', exact: true})
        .click()
      await page.locator('.alx-failure').waitFor()
    },
    preparePrototype: async (page) => {
      await showPrototypeState(page, 'The next change is not saved')
      await fillIn(page)
      await page
        .getByRole('button', {name: 'Merge for good', exact: true})
        .click()
      await page.locator('.trouble').waitFor()
    },
    parts: [
      {
        name: 'Bar with the buttons',
        below: 'window',
        app: '.actions',
        prototype: '.mbar',
        leaveOut: ['height', 'space above']
      },
      // The button that merges is also the one that tries again.
      ...buildTroubleParts('Bar with the buttons', 'Try again')
        .filter(({name}) => name !== 'Try again')
        .map((part) =>
          part.below === undefined
            ? part
            : {...part, below: undefined, alongside: part.below}
        )
    ]
  },
  {
    ...merge,
    name: 'merge-unfinished',
    prepareApp: async (page) => {
      await addFirstOfferedIdea(page)
      await page.locator('alx-merge-way-back a').click()
      await page.locator('.unfinished-merge').waitFor()
    },
    preparePrototype: async (page) => {
      await addFirstOfferedIdea(page)
      await page.evaluate(() => {
        location.hash = '#/idea/drip'
      })
      await page.getByText('You have an unfinished Merge of').waitFor()
    },
    parts: [
      {
        name: 'Core Statement',
        below: 'window',
        app: '.core-statement',
        prototype: '.core',
        leaveOut: ['height', 'space above']
      },
      {
        name: 'Unfinished Merge',
        below: 'Core Statement',
        app: '.unfinished-merge',
        prototype: '.head .info',
        leaveOut: ['height']
      }
    ]
  }
]
