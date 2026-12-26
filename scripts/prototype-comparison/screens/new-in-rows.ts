import type {ComparedScreen} from '../compared-screen.ts'

/** An Idea that got a Note by an Agent since the last visit. */
export const newInRowsScreen: ComparedScreen = {
  name: 'new-in-rows',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: async (page) => {
    await page.route('**/api/ideas/*', async (route) => {
      const response = await route.fetch()
      const idea = (await response.json()) as {contributions: object[]}
      const byAgent = {
        ...idea.contributions.at(-1),
        kind: 'note',
        body: 'Does it whistle?',
        agentClientId: 'research-agent',
        agentName: 'Research Agent',
        createdAt: new Date(Date.now() + 60_000).toISOString()
      }
      await route.fulfill({
        response,
        json: {...idea, contributions: [...idea.contributions, byAgent]}
      })
    })
    await page.reload()
    await page.locator('alx-summary-row .new').first().waitFor()
  },
  prototypeAddress: '#/idea/pantry',
  parts: [
    {
      name: 'Name of the row',
      below: 'window',
      app: 'alx-summary-row .title:has(.new)',
      prototype: '.sec .tt:has(em)',
      leaveOut: ['height', 'space above', 'space inside top']
    },
    {
      name: 'New',
      alongside: 'Name of the row',
      app: 'alx-summary-row .new',
      prototype: '.sec .tt em',
      leaveOut: [
        'distance from the left',
        'distance from the top of the part beside it'
      ]
    }
  ]
}
