import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaFormParts} from './build-idea-form-parts.ts'
import {openIdeaForm} from './open-idea-form.ts'

const {prepareApp, preparePrototype} = openIdeaForm('Change the Idea Type')
const chooseOther = async (page: Page): Promise<void> => {
  await page.getByRole('radio', {name: 'Other'}).check()
}

/** With Other chosen, which the form warns about. */
export const ideaTypeFormScreen: ComparedScreen = {
  name: 'idea-type-form',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prototypeAddress: '#/idea/drip',
  prepareApp: async (page, size) => {
    await prepareApp?.(page, size)
    await chooseOther(page)
  },
  preparePrototype: async (page, size) => {
    await preparePrototype?.(page, size)
    await chooseOther(page)
  },
  parts: [
    ...buildIdeaFormParts('Change Idea Type', 'Warning'),
    {
      name: 'First Idea Type',
      below: 'Label',
      app: 'form .alx-option',
      prototype: 'form .opt'
    },
    {
      name: 'Radio button',
      alongside: 'First Idea Type',
      ...findOnBothSides('form input[type=radio]')
    },
    {
      name: 'Swatch',
      alongside: 'First Idea Type',
      app: 'form .alx-swatch',
      prototype: 'form .swatch'
    },
    {
      name: 'Hint of the Idea Type',
      alongside: 'First Idea Type',
      app: 'form .alx-option-hint',
      prototype: 'form .opt small'
    },
    {
      name: 'Last Idea Type',
      below: 'First Idea Type',
      app: 'form .alx-option >> nth=4',
      prototype: 'form .opt >> nth=4'
    },
    {
      name: 'Warning',
      below: 'Last Idea Type',
      app: 'form .retype-warning',
      prototype: 'form .hint.warn'
    }
  ]
}
