import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {deleteInPrototype} from './delete-in-prototype.ts'

const serveOnlyMergedIdeas = async (page: Page): Promise<void> => {
  await page.route('**/api/ideas', async (route) => {
    const response = await route.fetch()
    const ideas = (await response.json()) as Record<string, unknown>[]
    await route.fulfill({
      response,
      json: ideas.map((idea) => ({...idea, mergedIntoTitle: 'Tea cosy'}))
    })
  })
  await page.reload()
  await page.locator('.merged-originals').waitFor()
}

const deleteOtherIdeas = async (page: Page): Promise<void> => {
  const problem = page.url()
  const ideas = await page
    .locator('.street a')
    .evaluateAll((links: HTMLAnchorElement[]) => links.map(({href}) => href))
  for (const idea of ideas) {
    await page.goto(idea)
    await deleteInPrototype(page, 'Idea')
  }
  await page.goto(problem)
  await page.locator('.bare').waitFor()
}

/** An opened Problem that only merged originals are linked to. */
export const problemOnlyMergedIdeasScreen: ComparedScreen = {
  name: 'problem-only-merged-ideas',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prepareApp: serveOnlyMergedIdeas,
  prototypeAddress: '#/problem/p5',
  preparePrototype: deleteOtherIdeas,
  parts: [
    {
      name: 'Opened Problem in the list',
      app: '.rows .shown',
      prototype: '.plist [aria-current]',
      below: 'window',
      // It stands where its Title puts it.
      leaveOut: ['space above'],
      onlyOn: 'desktop'
    },
    {
      name: 'Only merged Ideas',
      app: '.rows .shown .no-ideas',
      prototype: '.plist [aria-current] .zero',
      alongside: 'Opened Problem in the list',
      onlyOn: 'desktop'
    },
    {
      name: 'Empty street',
      app: '.empty-street',
      prototype: '.bare',
      below: 'window',
      // How long the texts above it are.
      leaveOut: ['height', 'space above', 'space inside top']
    },
    {
      name: 'Text on the street',
      app: '.empty-street p',
      prototype: '.bare p',
      alongside: 'Empty street',
      leaveOut: ['distance from the top of the part beside it']
    },
    {
      name: 'Line about merged Ideas',
      app: '.merged-originals',
      prototype: '.mergedline',
      below: 'Empty street',
      leaveOut: ['height']
    }
  ]
}
