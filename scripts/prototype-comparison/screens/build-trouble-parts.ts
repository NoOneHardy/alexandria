import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** What failed, with the button that deals with it. */
export const buildTroubleParts = (
  above: string,
  button: string
): ComparedPart[] => [
  {
    name: 'What failed',
    below: above,
    app: '.alx-failure',
    prototype: '.trouble'
  },
  {
    name: 'Icon of what failed',
    alongside: 'What failed',
    app: '.alx-failure svg',
    prototype: '.trouble svg'
  },
  {
    name: 'Text of what failed',
    alongside: 'What failed',
    app: '.alx-failure p',
    prototype: '.trouble p'
  },
  {
    name: button,
    alongside: 'What failed',
    ...findOnBothSides((page: Page) =>
      page.getByRole('button', {name: button, exact: true})
    )
  }
]
