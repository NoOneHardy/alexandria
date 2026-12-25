import {test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'

// An empty collection shows the invitation to capture the first Idea instead
// of the list. The tests share one collection and expect the list, so it holds
// an Idea before the first of them runs.
test('the collection holds an Idea', async ({page}) => {
  const run = randomSuffix()
  await logInAndOpenIdeas(page)
  await captureIdea(page, `First Idea ${run}`, `What stands here first ${run}`)
})
