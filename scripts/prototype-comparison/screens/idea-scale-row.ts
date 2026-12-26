import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildOpenRowPart} from './build-open-row-part.ts'
import {openIdeaRow} from './open-idea-row.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Scale')
}

/** The Scale of an Idea, with Small chosen. */
export const ideaScaleRowScreen: ComparedScreen = {
  name: 'idea-scale-row',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/drip',
  preparePrototype: prepare,
  parts: [
    buildOpenRowPart('Scale'),
    {name: 'Small', below: 'Open row', app: '.alx-pick', prototype: '.pick'},
    {
      name: 'Drawing of Small',
      alongside: 'Small',
      app: '.alx-pick svg',
      prototype: '.pick svg'
    },
    {
      name: 'Name of Small',
      alongside: 'Small',
      app: '.alx-pick .label',
      prototype: '.pick b',
      leaveOut: ['width']
    },
    {
      name: 'Hint of Small',
      alongside: 'Small',
      app: '.alx-pick .alx-option-hint',
      prototype: '.pick small'
    },
    {
      name: 'Large',
      alongside: 'Small',
      app: '.alx-pick >> nth=1',
      prototype: '.pick >> nth=1'
    }
  ]
}
