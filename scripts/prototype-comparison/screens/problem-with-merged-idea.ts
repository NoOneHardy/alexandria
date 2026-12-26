import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

type ServedIdea = Record<string, unknown>

// Two more Ideas and a merged original stand beside the one of the Problem.
const serveMoreIdeas = async (page: Page): Promise<void> => {
  const problemId = new URL(page.url()).pathname.split('/').at(-1)
  await page.route('**/api/ideas', async (route) => {
    const response = await route.fetch()
    const ideas = (await response.json()) as ServedIdea[]
    const idea = ideas.find(({problems}) =>
      (problems as {id: string}[]).some(({id}) => id === problemId)
    )
    await route.fulfill({
      response,
      json: [
        ...ideas,
        {...idea, id: 'second', title: 'Tea cosy'},
        {...idea, id: 'third', title: 'Thermos cup'},
        {
          ...idea,
          id: 'merged',
          title: 'Warm teapot',
          mergedIntoTitle: 'Tea cosy'
        }
      ]
    })
  })
  await page.reload()
  await page.locator('.merged-originals').waitFor()
}

/** A street with several Ideas and the line that names a merged original. */
export const problemWithMergedIdeaScreen: ComparedScreen = {
  name: 'problem-with-merged-idea',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prepareApp: serveMoreIdeas,
  prototypeAddress: '#/problem/p5',
  parts: [
    {
      name: 'Second Idea on the street',
      ...findOnBothSides('.street > li:nth-child(2)'),
      below: 'window',
      // How long the texts above and the Title are.
      leaveOut: [
        'height',
        'space above',
        'space inside left',
        'space beside the icon'
      ]
    },
    {
      name: 'Why an Idea on the street needs the person',
      app: '.street .reason',
      prototype: '.street .nd',
      below: 'window',
      // How long it is and which Idea it stands at.
      leaveOut: [
        'width',
        'height',
        'distance from the left',
        'space above',
        'space inside left'
      ]
    },
    {
      name: 'Line about merged Ideas',
      app: '.merged-originals',
      prototype: '.mergedline',
      below: 'Street',
      leaveOut: ['height']
    },
    {
      name: 'Street',
      ...findOnBothSides('.street'),
      below: 'window',
      leaveOut: ['height', 'space above', 'space inside left']
    },
    {
      name: 'Merged Idea',
      app: '.merged-originals a',
      prototype: '.mergedline a',
      alongside: 'Line about merged Ideas',
      leaveOut: ['width']
    }
  ]
}
