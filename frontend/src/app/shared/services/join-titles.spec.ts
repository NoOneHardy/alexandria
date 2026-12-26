import {describe, expect, it} from 'vitest'
import {joinTitles} from './join-titles'

describe('joinTitles', () => {
  it.each([
    {titles: ['Kettle'], joined: 'Kettle'},
    {titles: ['Kettle', 'Teapot'], joined: 'Kettle and Teapot'},
    {titles: ['Kettle', 'Teapot', 'Cup'], joined: 'Kettle, Teapot and Cup'},
    {
      titles: ['Kettle', 'Teapot', 'Cup', 'Tray'],
      joined: 'Kettle, Teapot and 2 more'
    }
  ])('names $titles.length', ({titles, joined}) => {
    expect(joinTitles(titles)).toBe(joined)
  })
})
