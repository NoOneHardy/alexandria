import type {Idea} from '@alexandria/common/idea-schema'
import {writeHandOffBrief} from '@alexandria/common/write-hand-off-brief'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildIdeaProblem} from '../../shared/testing/build-idea-problem'
import {buildLink} from '../testing/build-link'
import {listChangesSinceGraduation} from './list-changes-since-graduation'

const READY_KETTLE = buildIdea({
  id: 'kettle',
  title: 'Tea-minded kettle',
  coreStatement: 'A kettle that knows its tea.\n\n## Why\n\nTea is picky.',
  stage: 'ready',
  scale: 'small',
  firstStep: 'Ask five tea drinkers',
  graduationLink: 'https://github.com/example/kettle'
})
const GRADUATED_KETTLE: Idea = {
  ...READY_KETTLE,
  stage: 'graduated',
  handOffBrief: writeHandOffBrief(READY_KETTLE)
}

describe('listChangesSinceGraduation', () => {
  it('names nothing while the Idea is as it Graduated', () => {
    expect(listChangesSinceGraduation(GRADUATED_KETTLE)).toEqual([])
  })

  it('names each part that was changed, added or taken away', () => {
    expect(
      listChangesSinceGraduation({
        ...GRADUATED_KETTLE,
        title: 'Tea kettle',
        firstStep: null,
        problems: [buildIdeaProblem({id: 'bitter-tea'})],
        questions: [
          {id: 'who', text: 'Who pays?', blocking: false, answer: 'I do'}
        ]
      })
    ).toEqual(['Title', 'Problems', 'Answered Questions', 'First Step'])
  })

  it('names the part whose own headings changed, not the headings', () => {
    expect(
      listChangesSinceGraduation({
        ...GRADUATED_KETTLE,
        coreStatement: 'A kettle that knows its tea.\n\n## Because\n\nIt can.'
      })
    ).toEqual(['Core Statement'])
  })

  it('leaves out Notes, Links and open Questions, which no Hand-off Brief holds', () => {
    expect(
      listChangesSinceGraduation({
        ...GRADUATED_KETTLE,
        contributions: [buildContribution({kind: 'note', body: 'Ask Grace'})],
        links: [buildLink({id: 'teapot', relationship: 'builds-on'})],
        questions: [
          {id: 'who', text: 'Who pays?', blocking: true, answer: null}
        ]
      })
    ).toEqual([])
  })

  it('takes a Hand-off Brief written before punctuation was escaped for the same', () => {
    expect(
      listChangesSinceGraduation({
        ...GRADUATED_KETTLE,
        handOffBrief: writeHandOffBrief(READY_KETTLE).replace(
          'Tea\\-minded',
          'Tea-minded'
        )
      })
    ).toEqual([])
  })

  it('names nothing before Graduation', () => {
    expect(
      listChangesSinceGraduation({
        ...READY_KETTLE,
        handOffBrief: '# Another kettle'
      })
    ).toEqual([])
  })
})
