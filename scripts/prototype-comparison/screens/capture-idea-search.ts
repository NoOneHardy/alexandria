import {buildSearchScreen} from './build-search-screen.ts'

export const captureIdeaSearchScreen = buildSearchScreen({
  name: 'capture-idea-search',
  design: 'capture-an-idea',
  opener: 'Link an Idea',
  label: 'Which Idea is it linked to?'
})
