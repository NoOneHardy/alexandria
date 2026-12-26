import {buildSearchScreen} from './build-search-screen.ts'

export const captureProblemSearchScreen = buildSearchScreen({
  name: 'capture-problem-search',
  design: 'problems',
  opener: 'Link a Problem',
  label: 'Which Problem does it address?'
})
