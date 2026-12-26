import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const showWhole = async (page: Page): Promise<void> => {
  await page.getByRole('button', {name: 'Show all, about'}).click()
  await page.evaluate(() => {
    scrollTo(0, 0)
  })
}

/** A Hand-off Brief by an Agent, shown whole. */
export const agentBriefScreen: ComparedScreen = {
  name: 'agent-brief',
  design: 'graduate-an-idea',
  appAddress: ({agentBriefIdea}) => agentBriefIdea,
  prepareApp: showWhole,
  prototypeAddress: '#/idea/things',
  preparePrototype: showWhole,
  parts: [
    {
      name: 'Heading of the Hand-off Brief',
      below: 'window',
      ...findOnBothSides('main h3:text-is("Hand-off Brief")'),
      leaveOut: ['space above']
    },
    {
      name: 'Versions',
      below: 'Heading of the Hand-off Brief',
      ...findOnBothSides((page) =>
        page.getByRole('group', {name: 'Version of the Hand-off Brief'})
      )
    },
    {
      name: 'Version by the Agent',
      alongside: 'Versions',
      ...findOnBothSides('main [role=group] button[aria-pressed=true]'),
      leaveOut: ['width']
    },
    {
      name: 'Generated',
      alongside: 'Versions',
      after: 'Version by the Agent',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Generated', exact: true})
      )
    },
    {
      name: 'Buttons',
      below: 'window',
      app: '.tools',
      prototype: '.tools',
      // Where it sticks depends on the length of the document.
      leaveOut: ['space above']
    },
    {
      name: 'Show less',
      alongside: 'Buttons',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Show less', exact: true})
      )
    }
  ]
}
