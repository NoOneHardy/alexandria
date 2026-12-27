import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestPlan} from '../testing/build-test-plan'
import {listSigns} from './list-signs'

const PLANTS = {
  problemId: 'plants',
  title: 'Thirsty plants',
  position: {x: 0, z: 0}
}
const LOOSE = buildTestBuilding('loose', 'brick', 0, -9)

function buildAt(ideaId: string, x: number, z: number) {
  return {...buildTestBuilding(ideaId, 'house', x, z), homeProblemId: 'plants'}
}

describe('listSigns', () => {
  it('names each Neighbourhood by its Problem, around the middle of its Buildings', () => {
    const buildings = [buildAt('drip', 3, 0), buildAt('can', 9, 6)]

    expect(
      listSigns(buildTestPlan({neighbourhoods: [PLANTS], buildings}))
    ).toEqual([
      {
        problemId: 'plants',
        title: 'Thirsty plants',
        buildings,
        middle: {x: 6, z: 3},
        halfWidth: 3,
        halfDepth: 3
      }
    ])
  })

  it('names the Brickyard, which has no Problem, only while something lies there', () => {
    const [sign] = listSigns(buildTestPlan({buildings: [LOOSE]}))

    expect(sign).toMatchObject({problemId: null, title: 'Brickyard'})
    expect(
      listSigns(
        buildTestPlan({
          neighbourhoods: [PLANTS],
          buildings: [buildAt('drip', 0, 0)]
        })
      )
    ).toHaveLength(1)
  })

  it('gives no sign to a Neighbourhood without a Building', () => {
    expect(listSigns(buildTestPlan({neighbourhoods: [PLANTS]}))).toEqual([])
  })

  it('lists those with the most Buildings first', () => {
    const plan = buildTestPlan({
      neighbourhoods: [PLANTS],
      buildings: [LOOSE, buildAt('drip', 3, 0), buildAt('can', 9, 6)]
    })

    expect(listSigns(plan).map(({title}) => title)).toEqual([
      'Thirsty plants',
      'Brickyard'
    ])
  })
})
