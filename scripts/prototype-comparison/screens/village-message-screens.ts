import type {Page} from '@playwright/test'
import {disableWebGl} from '../../../e2e/disable-web-gl.ts'
import {serveVillage} from '../../../e2e/serve-village.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTextPart} from './build-text-part.ts'
import {openPrototypeVillageInState} from './open-prototype-village-in-state.ts'

interface VillageMessage {
  name: string
  wayOn: string
  /** What the prototype's bar calls the state. */
  prototypeState: string
  bringAppIntoState: (page: Page) => Promise<unknown>
  hasIcon?: boolean
}

const MESSAGES: readonly VillageMessage[] = [
  {
    name: 'village-not-loaded',
    wayOn: 'Try again',
    prototypeState: 'Nothing can be loaded',
    bringAppIntoState: (page) =>
      page.route('**/api/village', (route) => route.abort())
  },
  {
    name: 'village-without-webgl',
    wayOn: 'Open the list of Ideas',
    prototypeState: 'The browser can\u2019t draw the Village',
    bringAppIntoState: disableWebGl
  },
  {
    name: 'village-first-use',
    wayOn: 'Capture your first Idea',
    prototypeState: 'First use',
    bringAppIntoState: (page) => serveVillage(page),
    hasIcon: true
  }
]

/** What the Village says in place of its scene. */
export const villageMessageScreens: readonly ComparedScreen[] = MESSAGES.map(
  ({name, wayOn, prototypeState, bringAppIntoState, hasIcon}) => ({
    name,
    design: 'village',
    appAddress: () => '/ideas',
    prepareApp: async (page) => {
      await bringAppIntoState(page)
      await page.goto('/village')
      await page.getByText(wayOn, {exact: true}).waitFor()
    },
    prototypeAddress: '#/',
    preparePrototype: (page) =>
      openPrototypeVillageInState(page, prototypeState),
    parts: buildMessageScreenParts(wayOn, hasIcon ?? false)
  })
)

function buildMessageScreenParts(
  wayOn: string,
  hasIcon: boolean
): ComparedPart[] {
  const parts: ComparedPart[] = [
    {
      name: 'Message',
      app: 'alx-village .message',
      prototype: '.vmsg',
      below: 'window'
    },
    {
      name: 'Title',
      ...findOnBothSides((page) => page.getByRole('heading', {level: 1})),
      alongside: 'Message'
    },
    {
      name: 'Text',
      app: 'alx-village .message p',
      prototype: '.vmsg p',
      below: 'Title'
    },
    buildTextPart(wayOn, wayOn, {below: 'Text'})
  ]
  if (hasIcon) {
    parts.push({
      name: `Icon of ${wayOn}`,
      ...findOnBothSides((page) =>
        page.getByText(wayOn, {exact: true}).locator('svg')
      ),
      alongside: wayOn
    })
  }
  return parts
}
