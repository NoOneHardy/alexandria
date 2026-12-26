import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildLink} from '../testing/build-link'
import {summarizeLeftBehind} from './summarize-left-behind'

describe('summarizeLeftBehind', () => {
  it('names nothing on Sparks that have only what goes along', () => {
    expect(
      summarizeLeftBehind([
        buildIdea({
          id: 'kettle',
          questions: [{id: 'open', text: 'Who?', blocking: false, answer: null}]
        }),
        buildIdea({id: 'teapot', stage: 'shelved', shelvedFrom: 'spark'})
      ])
    ).toEqual([])
  })

  it('adds up what the new Spark does not get from any of them', () => {
    expect(
      summarizeLeftBehind([
        buildIdea({
          id: 'kettle',
          title: 'Kettle',
          stage: 'ready',
          scale: 'small',
          firstStep: 'Ask ten tea drinkers',
          questions: [
            {id: 'one', text: 'Who?', blocking: false, answer: 'Everyone'}
          ],
          links: [buildLink({id: 'lamp', relationship: 'builds-on'})],
          contributions: [buildContribution({kind: 'note', body: 'It sings'})]
        }),
        buildIdea({
          id: 'teapot',
          title: 'Teapot',
          stage: 'shelved',
          shelvedFrom: 'shaped',
          scale: 'large',
          links: [buildLink({id: 'cup', relationship: 'merged-from'})],
          contributions: [buildContribution({kind: 'note', body: 'It drips'})]
        }),
        buildIdea({id: 'tray', title: 'Tray'})
      ])
    ).toEqual([
      'the stage of Kettle and Teapot',
      '2 Scales',
      '1 answered Question',
      '1 First Step',
      '2 Notes',
      '1 Link',
      'what they were merged from'
    ])
  })
})
