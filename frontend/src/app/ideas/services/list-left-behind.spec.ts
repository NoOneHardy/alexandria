import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildLink} from '../testing/build-link'
import {listLeftBehind} from './list-left-behind'

describe('listLeftBehind', () => {
  it('names nothing on a Spark that has only what goes along', () => {
    expect(
      listLeftBehind(
        buildIdea({
          id: 'kettle',
          questions: [
            {id: 'open', text: 'Who?', blocking: false, answer: null}
          ],
          assumptions: [
            {id: 'daily', text: 'Daily', state: 'untested', note: null}
          ]
        })
      )
    ).toEqual([])
  })

  it('names everything the new Spark does not get', () => {
    expect(
      listLeftBehind(
        buildIdea({
          id: 'kettle',
          stage: 'ready',
          scale: 'small',
          firstStep: 'Ask ten tea drinkers',
          questions: [
            {id: 'one', text: 'Who?', blocking: false, answer: 'Everyone'},
            {id: 'two', text: 'Why?', blocking: false, answer: 'Tea'}
          ],
          links: [
            buildLink({id: 'lamp', relationship: 'builds-on'}),
            buildLink({id: 'cup', relationship: 'merged-from'})
          ],
          contributions: [buildContribution({kind: 'note', body: 'It sings'})]
        })
      )
    ).toEqual([
      'the stage Ready',
      'Scale Small',
      '2 answered Questions',
      'the First Step',
      '1 Note',
      '1 Link',
      'what it was merged from'
    ])
  })

  it('names the stage a Shelved Idea was left at', () => {
    expect(
      listLeftBehind(
        buildIdea({id: 'kettle', stage: 'shelved', shelvedFrom: 'explored'})
      )
    ).toEqual(['the stage Explored'])
    expect(
      listLeftBehind(
        buildIdea({id: 'kettle', stage: 'shelved', shelvedFrom: 'spark'})
      )
    ).toEqual([])
  })
})
