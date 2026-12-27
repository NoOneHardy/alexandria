import type {Page} from '@playwright/test'
import {graduateForGood} from '../../../e2e/graduate-for-good.ts'
import {KETTLE_TITLE} from '../../../e2e/kettle-title.ts'
import {serveLooseEnds} from '../../../e2e/serve-loose-ends.ts'
import {startGraduating} from '../../../e2e/start-graduating.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {answerWithoutGraduating} from './answer-without-graduating.ts'
import {buildCardParts} from './build-card-parts.ts'
import {buildMessageParts} from './build-message-parts.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {showInCard} from './show-in-card.ts'
import {showPrototypeState} from './show-prototype-state.ts'

// As in the prototype, whose link leads to the same host.
const LINK = 'https://example.org/pencil'

const page = {
  design: 'graduate-an-idea',
  appAddress: ({readyIdea}) => readyIdea,
  prototypeAddress: '#/idea/lantern'
} satisfies Partial<ComparedScreen>

const showReadyIdeaInCard = async (app: Page): Promise<void> => {
  await answerWithoutGraduating(app)
  await showInCard(app, `${KETTLE_TITLE} ready`)
}

const graduate = async (shown: Page): Promise<void> => {
  await startGraduating(shown, LINK)
  await graduateForGood(shown)
}

const openConfirmation = async (shown: Page): Promise<void> => {
  await startGraduating(shown, LINK)
}

const openInPrototype = async (prototype: Page): Promise<void> => {
  await prototype.locator('.lfi input').fill(LINK)
  await prototype.getByRole('button', {name: 'Graduate …', exact: true}).click()
}

const getDialog = (shown: Page) => shown.locator('[role=dialog], dialog[open]')

const findInDialog = (selector: string) =>
  findOnBothSides((shown: Page) => getDialog(shown).locator(selector).first())

const findButton = (name: string) =>
  findOnBothSides((shown: Page) =>
    shown.getByRole('button', {name, exact: true})
  )

/** What stands below the link while something is loose. */
const looseParts: readonly ComparedPart[] = [
  {
    name: 'Worth a second look',
    below: 'Hint of the link',
    app: 'alx-loose-ends h3',
    prototype: '.loose h3'
  },
  {
    name: 'Icon of Worth a second look',
    alongside: 'Worth a second look',
    app: 'alx-loose-ends h3 svg',
    prototype: '.loose h3 svg'
  },
  {
    name: 'First point',
    below: 'Worth a second look',
    app: 'alx-loose-ends .alx-link',
    prototype: '.loose .lnk',
    leaveOut: ['width', 'height']
  },
  {
    name: 'What becomes of it',
    below: 'First point',
    app: 'alx-loose-ends .note',
    prototype: '.loose li small',
    leaveOut: ['width', 'height']
  }
]

const hintPart: ComparedPart = {
  name: 'Hint of the link',
  below: 'window',
  app: 'alx-graduation-form .note',
  prototype: '.lfi .hint',
  leaveOut: ['space above']
}

const dialogParts: readonly ComparedPart[] = [
  {
    name: 'Dialog',
    below: 'window',
    ...findOnBothSides(getDialog),
    // The Title sets how many lines there are.
    leaveOut: ['height', 'space above']
  },
  {
    name: 'Title of the dialog',
    alongside: 'Dialog',
    ...findInDialog('h2'),
    leaveOut: ['height']
  },
  {
    name: 'Box with the link',
    below: 'Title of the dialog',
    app: '.cdk-dialog-container .link',
    prototype: '.cl2',
    leaveOut: ['space above']
  },
  {
    name: 'Link',
    alongside: 'Box with the link',
    ...findInDialog('a')
  },
  {
    name: 'Icon of the link',
    alongside: 'Box with the link',
    ...findInDialog('a svg')
  },
  {
    name: 'What is final',
    below: 'Box with the link',
    ...findInDialog('ul')
  },
  {
    name: 'Second thing that is final',
    alongside: 'What is final',
    ...findInDialog('li:nth-child(2)')
  },
  {
    name: 'Graduate for good',
    below: 'window',
    ...findButton('Graduate for good'),
    leaveOut: ['space above']
  },
  {
    name: 'Not yet',
    alongside: 'Graduate for good',
    after: 'Graduate for good',
    ...findButton('Not yet')
  }
]

/** Graduating an Idea, on its page and in the card, in each of its states. */
export const graduatingScreens: readonly ComparedScreen[] = [
  {
    ...page,
    name: 'graduate-something-loose',
    prepareApp: async (app) => {
      await serveLooseEnds(app)
      await app.reload()
      await app.getByText('Worth a second look').waitFor()
    },
    prototypeAddress: '#/idea/repair',
    parts: [
      hintPart,
      ...looseParts,
      {
        name: 'First Question',
        below: 'window',
        app: 'alx-loose-ends .text',
        prototype: '.loose li p',
        leaveOut: ['width', 'height', 'space above']
      },
      {
        name: 'Graduate …',
        below: 'window',
        ...findButton('Graduate …'),
        leaveOut: ['space above']
      },
      {
        name: 'What stays behind',
        below: 'Graduate …',
        app: '.staying',
        prototype: '.stays',
        leaveOut: ['width', 'height']
      }
    ]
  },
  {
    ...page,
    name: 'graduate-link-missing',
    prepareApp: async (app) => {
      await app.getByRole('button', {name: 'Graduate …', exact: true}).click()
      await app.getByText('Give the link to').waitFor()
    },
    preparePrototype: async (prototype) => {
      await prototype
        .getByRole('button', {name: 'Graduate …', exact: true})
        .click()
      await prototype.getByText('Give the link to').waitFor()
    },
    parts: [
      {
        name: 'Field for the link',
        below: 'window',
        app: 'alx-graduation-form input',
        prototype: '.lfi input',
        leaveOut: ['space above']
      },
      {
        name: 'Error of the link',
        below: 'Field for the link',
        app: 'alx-graduation-form .note .text',
        prototype: '.lfi .hint.err',
        leaveOut: ['width']
      }
    ]
  },
  {
    ...page,
    name: 'graduate-confirmation',
    prepareApp: openConfirmation,
    preparePrototype: openInPrototype,
    parts: dialogParts
  },
  {
    ...page,
    name: 'graduate-confirmation-loose',
    prepareApp: async (app) => {
      await serveLooseEnds(app)
      await app.reload()
      await openConfirmation(app)
    },
    prototypeAddress: '#/idea/repair',
    preparePrototype: openInPrototype,
    parts: [
      ...dialogParts,
      {
        name: 'Loose ends',
        below: 'Title of the dialog',
        app: '.cdk-dialog-container .loose-ends',
        prototype: '.with'
      },
      {
        name: 'Icon of the loose ends',
        alongside: 'Loose ends',
        app: '.cdk-dialog-container .loose-ends svg',
        prototype: '.with svg'
      },
      {
        name: 'Merge that turns stale',
        below: 'What is final',
        app: '.cdk-dialog-container .alx-stale',
        prototype: 'dialog[open] .stale',
        leaveOut: ['height']
      }
    ]
  },
  {
    ...page,
    name: 'graduate-not-saved',
    prepareApp: async (app) => {
      await app.route('**/api/ideas/*/graduate', (route) => route.abort())
      await graduate(app)
      await app.locator('.alx-failure').waitFor()
    },
    preparePrototype: async (prototype) => {
      await showPrototypeState(prototype, 'The next change is not saved')
      await openInPrototype(prototype)
      await graduateInPrototype(prototype)
      await prototype.locator('.trouble').waitFor()
    },
    parts: [
      hintPart,
      ...buildTroubleParts('Hint of the link', 'Try again').filter(
        ({name}) => name !== 'Try again'
      )
    ]
  },
  {
    ...page,
    name: 'needs-you-graduated',
    appAddress: () => '/ideas',
    prepareApp: async (app) => {
      await showReadyIdeaInCard(app)
      await graduate(app)
      await app.locator('alx-graduated-result').waitFor()
    },
    prototypeAddress: '#/',
    preparePrototype: async (prototype) => {
      await showInCard(prototype, 'Focus Lantern')
      await openInPrototype(prototype)
      await graduateInPrototype(prototype)
      await prototype.locator('.res').waitFor()
    },
    parts: [
      ...buildCardParts(),
      {
        name: 'Icon of the heading',
        alongside: 'Heading of the decision',
        app: 'alx-graduated-result h2 svg',
        prototype: '.res h2 svg'
      },
      {
        name: 'Where the work continues',
        below: 'Heading of the decision',
        app: 'alx-graduated-result p',
        prototype: '.res p'
      },
      {
        name: 'Host in the link',
        alongside: 'Where the work continues',
        app: 'alx-graduated-result b',
        prototype: '.res b'
      },
      {
        name: 'Copy as Markdown',
        below: 'Where the work continues',
        ...findButton('Copy as Markdown')
      },
      {
        name: 'Open the Idea',
        alongside: 'Copy as Markdown',
        after: 'Copy as Markdown',
        ...findOnBothSides((shown) =>
          shown.getByRole('link', {name: 'Open the Idea', exact: true})
        )
      }
    ]
  },
  {
    ...page,
    name: 'graduated-message',
    prepareApp: async (app) => {
      await answerWithoutGraduating(app)
      await graduate(app)
      await app.getByRole('button', {name: 'Next Idea', exact: true}).waitFor()
    },
    preparePrototype: async (prototype) => {
      await openInPrototype(prototype)
      await graduateInPrototype(prototype)
      await prototype
        .getByRole('button', {name: 'Next Idea', exact: true})
        .waitFor()
    },
    parts: buildMessageParts([
      {
        name: 'Next Idea',
        alongside: 'Message',
        ...findButton('Next Idea'),
        leaveOut: ['distance from the left']
      }
    ])
  }
]

// It ignores presses in the first half second as well, but a second press after
// a failed one would Graduate.
async function graduateInPrototype(prototype: Page): Promise<void> {
  await prototype.waitForTimeout(600)
  await prototype
    .getByRole('button', {name: 'Graduate for good', exact: true})
    .click()
  await prototype.locator('dialog[open]').waitFor({state: 'hidden'})
}
