import {describe, expect, it} from 'vitest'
import {buildMergeProposal} from '../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../shared/testing/build-proposal'
import {ProposalNotesPipe} from './proposal-notes.pipe'

const KETTLE = {id: 'kettle', title: 'Tea-minded kettle'}
const TEAPOT = {id: 'teapot', title: 'Self-warming teapot'}
const TRAY = {id: 'tray', title: 'Tea tray'}
const TEACUP = {id: 'teacup', title: 'Teacup'}
const SPOON = {id: 'spoon', title: 'Stirring spoon'}

describe('ProposalNotesPipe', () => {
  const pipe = new ProposalNotesPipe()

  it('notes a new Core Statement at its Idea', () => {
    const proposal = buildProposal({id: 'proposal-1', ideaId: KETTLE.id})

    expect([...pipe.transform([proposal])]).toEqual([
      [KETTLE.id, 'Proposal to decide']
    ])
  })

  it('notes nothing for a new Core Statement whose Idea was deleted', () => {
    const proposal = buildProposal({id: 'proposal-1', ideaId: null})

    expect([...pipe.transform([proposal])]).toEqual([])
  })

  it('names the other Ideas of a Merge at each of them', () => {
    const proposal = buildMergeProposal({
      id: 'proposal-1',
      originals: [KETTLE, TEAPOT, TRAY]
    })

    expect([...pipe.transform([proposal])]).toEqual([
      [KETTLE.id, 'Merge with Self-warming teapot and Tea tray to decide'],
      [TEAPOT.id, 'Merge with Tea-minded kettle and Tea tray to decide'],
      [
        TRAY.id,
        'Merge with Tea-minded kettle and Self-warming teapot to decide'
      ]
    ])
  })

  it('names three other Ideas, and counts the rest from four on', () => {
    const four = [KETTLE, TEAPOT, TRAY, TEACUP]

    expect(
      pipe
        .transform([buildMergeProposal({id: 'proposal-1', originals: four})])
        .get(KETTLE.id)
    ).toBe('Merge with Self-warming teapot, Tea tray and Teacup to decide')
    expect(
      pipe
        .transform([
          buildMergeProposal({id: 'proposal-1', originals: [...four, SPOON]})
        ])
        .get(KETTLE.id)
    ).toBe('Merge with Self-warming teapot, Tea tray and 2 more to decide')
  })

  it('names a deleted Idea and notes nothing at it', () => {
    const proposal = buildMergeProposal({
      id: 'proposal-1',
      originals: [KETTLE, {id: null, title: TEAPOT.title}]
    })

    expect([...pipe.transform([proposal])]).toEqual([
      [KETTLE.id, 'Merge with Self-warming teapot to decide']
    ])
  })

  it('counts several Merges of one Idea', () => {
    const notes = pipe.transform([
      buildMergeProposal({id: 'proposal-1', originals: [KETTLE, TEAPOT]}),
      buildMergeProposal({id: 'proposal-2', originals: [KETTLE, TRAY]})
    ])

    expect(notes.get(KETTLE.id)).toBe('2 Merges to decide')
    expect(notes.get(TRAY.id)).toBe('Merge with Tea-minded kettle to decide')
  })

  it('notes the Core Statement of an Idea first, whichever Proposal is older', () => {
    const rewrite = buildProposal({id: 'proposal-1', ideaId: KETTLE.id})
    const merge = buildMergeProposal({
      id: 'proposal-2',
      originals: [KETTLE, TEAPOT]
    })

    for (const proposals of [
      [rewrite, merge],
      [merge, rewrite]
    ]) {
      const notes = pipe.transform(proposals)
      expect(notes.get(KETTLE.id)).toBe('Proposal to decide')
      expect(notes.get(TEAPOT.id)).toBe(
        'Merge with Tea-minded kettle to decide'
      )
    }
  })
})
