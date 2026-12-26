import {describe, expect, it} from 'vitest'
import type {IdeaNeed} from '../models/idea-need'
import {buildMergeProposal} from '../testing/build-merge-proposal'
import {buildProposal} from '../testing/build-proposal'
import {IdeaNeedTextPipe} from './idea-need-text.pipe'

const KETTLE = {id: 'kettle', title: 'Tea-minded kettle'}
const TEAPOT = {id: 'teapot', title: 'Self-warming teapot'}
const TRAY = {id: 'tray', title: 'Tea tray'}
const TEACUP = {id: 'teacup', title: 'Teacup'}
const SPOON = {id: 'spoon', title: 'Stirring spoon'}

function buildMergeNeed(
  ...merges: {id: string | null; title: string}[][]
): IdeaNeed {
  return {
    kind: 'merge',
    proposals: merges.map((originals, index) =>
      buildMergeProposal({id: `proposal-${String(index)}`, originals})
    )
  }
}

describe('IdeaNeedTextPipe', () => {
  const pipe = new IdeaNeedTextPipe()

  it.each<{need: IdeaNeed; text: string}>([
    {
      need: {kind: 'core-statement', proposal: buildProposal({id: 'rewrite'})},
      text: 'Proposal to decide'
    },
    {need: {kind: 'question', openCount: 1}, text: 'Blocking Question open'},
    {need: {kind: 'question', openCount: 2}, text: '2 Blocking Questions open'},
    {need: {kind: 'move', nextStage: 'shaped'}, text: 'Can move to Shaped'},
    {need: {kind: 'move', nextStage: 'graduated'}, text: 'Can graduate'},
    {need: {kind: 'refuted'}, text: 'Assumption Refuted'}
  ])('says “$text”', ({need, text}) => {
    expect(pipe.transform(need)).toBe(text)
    expect(pipe.transform(need, KETTLE.id)).toBe(text)
  })

  it('names the other Ideas of a Merge at one of them', () => {
    const need = buildMergeNeed([KETTLE, TEAPOT, TRAY])

    expect(pipe.transform(need, KETTLE.id)).toBe(
      'Merge with Self-warming teapot and Tea tray to decide'
    )
    expect(pipe.transform(need, TRAY.id)).toBe(
      'Merge with Tea-minded kettle and Self-warming teapot to decide'
    )
    expect(pipe.transform(need)).toBe('Merge to decide')
  })

  it('names three other Ideas, and counts the rest from four on', () => {
    const four = [KETTLE, TEAPOT, TRAY, TEACUP]

    expect(pipe.transform(buildMergeNeed(four), KETTLE.id)).toBe(
      'Merge with Self-warming teapot, Tea tray and Teacup to decide'
    )
    expect(pipe.transform(buildMergeNeed([...four, SPOON]), KETTLE.id)).toBe(
      'Merge with Self-warming teapot, Tea tray and 2 more to decide'
    )
  })

  it('names a deleted Idea of a Merge', () => {
    const need = buildMergeNeed([KETTLE, {id: null, title: TEAPOT.title}])

    expect(pipe.transform(need, KETTLE.id)).toBe(
      'Merge with Self-warming teapot to decide'
    )
  })

  it('counts several Merges of one Idea', () => {
    const need = buildMergeNeed([KETTLE, TEAPOT], [KETTLE, TRAY])

    expect(pipe.transform(need, KETTLE.id)).toBe('2 Merges to decide')
    expect(pipe.transform(need)).toBe('2 Merges to decide')
  })
})
