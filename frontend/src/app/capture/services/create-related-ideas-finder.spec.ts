import type {Idea} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {createRelatedIdeasFinder} from './create-related-ideas-finder'

const CLOCK = buildIdea({
  id: 'clock',
  title: 'Pantry Clock',
  coreStatement:
    'A round magnet for the fridge door whose hand points to the food to eat next.'
})
const CAMERA = buildIdea({
  id: 'camera',
  title: 'Fridge Camera',
  coreStatement: 'Sends a picture of the shelves while you stand in the shop.'
})
const LAMP = buildIdea({
  id: 'lamp',
  title: 'Bedtime lamp',
  coreStatement: 'It dims when the children should sleep.'
})
const PENCIL = buildIdea({
  id: 'pencil',
  title: 'Pencil subscription',
  coreStatement: 'A new pencil every month.'
})
const IDEAS = [LAMP, CAMERA, PENCIL, CLOCK]

function findIds(
  text: {title?: string; coreStatement?: string},
  ideas: Idea[] = IDEAS
): string[] {
  return createRelatedIdeasFinder(ideas)({
    title: '',
    coreStatement: '',
    ...text
  }).map(({idea}) => idea.id)
}

describe('createRelatedIdeasFinder', () => {
  it('finds nothing for an empty form or for words that no Idea has', () => {
    expect(findIds({})).toEqual([])
    expect(findIds({title: 'Violin school'})).toEqual([])
  })

  it('finds an Idea by a word of its Title, whatever its case, accents and plural', () => {
    expect(findIds({title: 'PÉNCILS'})).toEqual(['pencil'])
  })

  it('finds an Idea by several words of its Core Statement, but not by one', () => {
    expect(findIds({coreStatement: 'A magnet'})).toEqual([])
    expect(
      findIds({coreStatement: 'A magnet that shows which food is old'})
    ).toEqual(['clock'])
  })

  it('leaves out words that say nothing, such as "the" and "when"', () => {
    expect(
      findIds({title: 'When the', coreStatement: 'It should when the a'})
    ).toEqual([])
  })

  it('puts the closest Idea first', () => {
    expect(
      findIds({
        title: 'Fridge clock',
        coreStatement: 'A magnet on the door that points to food'
      })
    ).toEqual(['clock', 'camera'])
  })

  it('counts a rare word more than one that many Ideas share', () => {
    const lamps = ['Desk', 'Floor', 'Street', 'Garden', 'Reading'].map((kind) =>
      buildIdea({id: kind, title: `${kind} lamp`})
    )
    const violin = buildIdea({id: 'violin', title: 'Violin stand'})

    expect(findIds({title: 'Violin lamp'}, [...lamps, violin])[0]).toBe(
      'violin'
    )
  })

  it('finds no more than three', () => {
    const lamps = ['Desk', 'Floor', 'Street', 'Garden'].map((kind) =>
      buildIdea({id: kind, title: `${kind} lamp`})
    )

    expect(
      findIds({title: 'Desk floor street garden lamp'}, lamps)
    ).toHaveLength(3)
  })

  it('leads from merged originals to the Idea at the end of their Merges, once', () => {
    const rota = buildIdea({
      id: 'rota',
      title: 'Watering rota',
      mergedIntoTitle: 'Watering club'
    })
    const club = buildIdea({
      id: 'club',
      title: 'Watering club',
      mergedIntoTitle: 'Plant sitters'
    })
    const sitters = buildIdea({
      id: 'sitters',
      title: 'Plant sitters',
      coreStatement: 'Neighbours who look after plants'
    })

    expect(
      createRelatedIdeasFinder([rota, club, sitters])({
        title: 'Watering rota',
        coreStatement: ''
      })
    ).toEqual([
      {
        idea: sitters,
        mergedOriginalTitle: 'Watering rota'
      }
    ])
  })

  it('still finds an Idea by a word it shares with the originals merged into it', () => {
    const originals = ['Travel', 'Quiet', 'Steel'].map((kind) =>
      buildIdea({
        id: kind,
        title: `${kind} kettle`,
        mergedIntoTitle: 'Kettle family'
      })
    )
    const family = buildIdea({id: 'family', title: 'Kettle family'})

    expect(findIds({title: 'Kettle'}, [...originals, family])).toEqual([
      'family'
    ])
  })

  it('leaves out originals whose Merges lead in a circle, after a Title was used again', () => {
    const rota = buildIdea({
      id: 'rota',
      title: 'Watering rota',
      mergedIntoTitle: 'Watering club'
    })
    const club = buildIdea({
      id: 'club',
      title: 'Watering club',
      mergedIntoTitle: 'Watering rota'
    })

    expect(findIds({title: 'Watering'}, [rota, club])).toEqual([])
  })

  it.each([
    {written: 'Pencilcase', found: ['pencil']},
    {written: 'Penc', found: ['pencil']},
    {written: 'Pen', found: []}
  ])(
    'finds a word by its beginning from four letters on: $written',
    ({written, found}) => {
      expect(findIds({title: written})).toEqual(found)
    }
  )

  it('leaves out a merged original whose new Idea is gone', () => {
    const rota = buildIdea({
      id: 'rota',
      title: 'Watering rota',
      mergedIntoTitle: 'Plant sitters'
    })

    expect(findIds({title: 'Watering rota'}, [rota])).toEqual([])
  })
})
