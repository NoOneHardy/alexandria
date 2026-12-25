import type {Idea} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {IdeaBuildingPipe} from './idea-building.pipe'

type DrawnIdea = Parameters<IdeaBuildingPipe['transform']>[0]

function buildDrawnIdea(idea: Partial<DrawnIdea>): DrawnIdea {
  return {
    id: 'kettle',
    ideaType: 'software',
    stage: 'spark',
    shelvedFrom: null,
    scale: null,
    mergedIntoTitle: null,
    ...idea
  } satisfies Partial<Idea>
}

describe('IdeaBuildingPipe', () => {
  const pipe = new IdeaBuildingPipe()

  it('draws an Idea solid, in the form of its stage and Scale, and names its Idea Type and stage', () => {
    expect(
      pipe.transform(
        buildDrawnIdea({
          ideaType: 'physical-product',
          stage: 'ready',
          scale: 'large'
        })
      )
    ).toEqual({
      form: 'skyscraper',
      ideaType: 'physical-product',
      state: 'solid',
      label: 'Physical Product, Ready'
    })
  })

  it('names only the Idea Type of an Idea outside the Lifecycle', () => {
    expect(
      pipe.transform(buildDrawnIdea({ideaType: 'other', stage: null}))
    ).toEqual({
      form: 'scenery',
      ideaType: 'other',
      state: 'solid',
      label: 'Other'
    })
  })

  it('draws a Shelved Idea as shelved, in the form of the stage it left, and names that stage', () => {
    expect(
      pipe.transform(
        buildDrawnIdea({
          ideaType: 'business',
          stage: 'shelved',
          shelvedFrom: 'ready',
          scale: 'small'
        })
      )
    ).toEqual({
      form: 'house',
      ideaType: 'business',
      state: 'shelved',
      label: 'Business, Shelved from Ready'
    })
  })

  it('draws a merged original as merged and calls it Merged instead of naming its frozen stage', () => {
    expect(
      pipe.transform(
        buildDrawnIdea({
          stage: 'shaped',
          scale: 'small',
          mergedIntoTitle: 'Teapot'
        })
      )
    ).toEqual({
      form: 'hut',
      ideaType: 'software',
      state: 'merged',
      label: 'Software, Merged'
    })
  })

  it('draws a merged original that froze while Shelved as merged, as its label says', () => {
    const {state, label} = pipe.transform(
      buildDrawnIdea({
        stage: 'shelved',
        shelvedFrom: 'explored',
        mergedIntoTitle: 'Teapot'
      })
    )

    expect({state, label}).toEqual({state: 'merged', label: 'Software, Merged'})
  })
})
