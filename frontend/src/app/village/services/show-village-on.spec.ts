import type {Contribution} from '@alexandria/common/contribution-schema'
import type {Building} from '@alexandria/common/building-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {countDaysSinceEpoch} from '../../shared/services/count-days-since-epoch'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestPlan} from '../testing/build-test-plan'
import {showVillageOn} from './show-village-on'

const DECEMBER = 11

function buildChange(
  kind: Contribution['kind'],
  body: string,
  date: number | null
): Contribution {
  return buildContribution({
    kind,
    body,
    createdAt:
      date === null ? null : new Date(2026, DECEMBER, date, 12).toISOString()
  })
}

function capture(date: number | null): Contribution {
  return buildChange('captured', 'Tea stays warm', date)
}

function moveTo(stage: string, date: number | null): Contribution {
  return buildChange('stage-changed', stage, date)
}

function showOn(
  date: number,
  ideas: Idea[],
  buildings: Building[] = ideas.map(({id}) =>
    buildTestBuilding(id, 'mansion', 0, 0)
  ),
  plan: Parameters<typeof buildTestPlan>[0] = {}
) {
  return showVillageOn(
    countDaysSinceEpoch(new Date(2026, DECEMBER, date)),
    buildTestPlan({...plan, buildings}),
    new Map(ideas.map((idea) => [idea.id, idea]))
  )
}

function readFormOn(date: number, idea: Idea): string | undefined {
  return showOn(date, [idea]).plan.buildings[0]?.form
}

const GROWN = buildIdea({
  id: 'kettle',
  stage: 'graduated',
  scale: 'large',
  contributions: [
    capture(2),
    moveTo('explored', 4),
    moveTo('shaped', 6),
    moveTo('ready', 8),
    buildChange('graduated', 'https://example.com', 10)
  ]
})

describe('showVillageOn', () => {
  it.each([
    [1, undefined],
    [2, 'brick'],
    [3, 'brick'],
    [4, 'construction-site'],
    [6, 'supermarket'],
    [8, 'skyscraper'],
    [10, 'tower-complex'],
    [20, 'tower-complex']
  ])('on day %i shows the form the Idea had then: %s', (date, form) => {
    expect(readFormOn(date, GROWN)).toBe(form)
  })

  it('keeps every Building on the Plot it has today', () => {
    const building = buildTestBuilding('kettle', 'tower-complex', 12, -6, 7)

    expect(showOn(2, [GROWN], [building]).plan.buildings).toEqual([
      {...building, form: 'brick'}
    ])
  })

  it('tells the stage an Idea had, beside all that it is today', () => {
    expect(showOn(4, [GROWN]).ideas.get('kettle')).toEqual({
      ...GROWN,
      stage: 'explored'
    })
  })

  it('shows a Shelved Building in the form it had left, until its Idea is revived', () => {
    const revived = buildIdea({
      id: 'kettle',
      stage: 'explored',
      contributions: [
        capture(2),
        moveTo('explored', 4),
        moveTo('shelved', 6),
        moveTo('explored', 8)
      ]
    })
    const readBuildingOn = (date: number) =>
      showOn(date, [revived]).plan.buildings[0]

    expect(readBuildingOn(6)).toMatchObject({
      form: 'construction-site',
      shelved: true
    })
    expect(readBuildingOn(8)).toMatchObject({
      form: 'construction-site',
      shelved: false
    })
  })

  it('goes back with an Idea that moved back', () => {
    const movedBack = buildIdea({
      id: 'kettle',
      contributions: [capture(2), moveTo('explored', 4), moveTo('spark', 6)]
    })

    expect(readFormOn(4, movedBack)).toBe('construction-site')
    expect(readFormOn(6, movedBack)).toBe('brick')
  })

  it('stands from the start in the form that changes without a date had led to, and replays the later ones', () => {
    const old = buildIdea({
      id: 'kettle',
      stage: 'ready',
      scale: 'small',
      contributions: [
        capture(null),
        moveTo('explored', null),
        moveTo('shaped', null),
        moveTo('ready', 8)
      ]
    })

    expect(readFormOn(1, old)).toBe('hut')
    expect(readFormOn(8, old)).toBe('house')
  })

  it('shows a Building as Small before its Scale was chosen', () => {
    const scaledLate = buildIdea({
      id: 'kettle',
      stage: 'shaped',
      scale: 'large',
      contributions: [
        capture(2),
        moveTo('shaped', 4),
        buildChange('scale-set', 'large', 6)
      ]
    })

    expect(readFormOn(4, scaledLate)).toBe('hut')
    expect(readFormOn(6, scaledLate)).toBe('supermarket')
    expect(readFormOn(4, {...scaledLate, scale: null})).toBe('hut')
  })

  it('shows an Other-type Idea as scenery from its first day, whatever stage it once had', () => {
    const other = buildIdea({
      id: 'kettle',
      ideaType: 'other',
      stage: null,
      contributions: [capture(2), moveTo('explored', 4)]
    })

    expect(readFormOn(1, other)).toBeUndefined()
    expect(readFormOn(2, other)).toBe('scenery')
    expect(readFormOn(4, other)).toBe('scenery')
  })

  it('starts again as a Brick once an Idea of the type Other is back in the Lifecycle', () => {
    const retyped = buildIdea({
      id: 'kettle',
      contributions: [
        capture(2),
        moveTo('explored', 4),
        buildChange('type-changed', 'other', 6),
        {
          ...buildChange('type-changed', 'software', 8),
          previousBody: 'other'
        }
      ]
    })

    expect(readFormOn(4, retyped)).toBe('construction-site')
    expect(readFormOn(8, retyped)).toBe('brick')
  })

  it('stands from the Merge on when an Idea was only merged', () => {
    const merged = buildIdea({
      id: 'kettle',
      contributions: [buildChange('merged', 'Teapot', 2)]
    })

    expect(readFormOn(1, merged)).toBeUndefined()
    expect(readFormOn(2, merged)).toBe('brick')
  })

  it('keeps the model of a Custom Building Set before its Idea was Shelved', () => {
    const shelved = buildIdea({
      id: 'kettle',
      stage: 'shelved',
      shelvedFrom: 'shaped',
      scale: 'small',
      contributions: [capture(2), moveTo('shaped', 4), moveTo('shelved', 6)]
    })
    const custom = {
      ...buildTestBuilding('kettle', 'hut', 0, 0),
      modelHash: 'shaped-model'
    }

    expect(showOn(4, [shelved], [custom]).plan.buildings[0]).toMatchObject({
      modelHash: 'shaped-model',
      shelved: false
    })
  })

  it('shows the model of a Custom Building Set only in the stage it was made for', () => {
    const custom = {
      ...buildTestBuilding('kettle', 'tower-complex', 0, 0),
      modelHash: 'graduated-model'
    }
    const readModelOn = (date: number) =>
      showOn(date, [GROWN], [custom]).plan.buildings[0]?.modelHash

    expect(readModelOn(8)).toBeNull()
    expect(readModelOn(10)).toBe('graduated-model')
  })

  it('has the roads the Ideas had led to by then', () => {
    const ideas = [2, 3, 4, 5, 6].map((date) =>
      buildIdea({
        id: `explored on ${String(date)}`,
        stage: 'explored',
        contributions: [capture(1), moveTo('explored', date)]
      })
    )

    expect(showOn(5, ideas).plan.roadStage).toBe('dirt')
    expect(showOn(6, ideas).plan.roadStage).toBe('gravel')
  })

  it('has only the roads that lead from a Building to the Brickyard', () => {
    const entrance = {x: 0, z: -9}
    const [near, far, aside] = [
      {x: 0, z: 0},
      {x: 0, z: 18},
      {x: 18, z: 0}
    ] as const
    const paths = [
      {from: near, to: entrance},
      {from: far, to: near},
      {from: aside, to: near}
    ]
    const residents = [
      {id: 'yard', date: 1, home: null, x: 4.5, z: -10.5},
      {id: 'near', date: 2, home: 'near', x: -4.5, z: 4.5},
      {id: 'far', date: 3, home: 'far', x: 4.5, z: 13.5},
      {id: 'aside', date: 4, home: 'aside', x: 13.5, z: 1.5}
    ]
    const ideas = residents.map(({id, date}) =>
      buildIdea({id, contributions: [capture(date)]})
    )
    const buildings = residents.map(({id, home, x, z}) => ({
      ...buildTestBuilding(id, 'brick', x, z),
      homeProblemId: home
    }))
    const readPathsOn = (date: number) =>
      showOn(date, ideas, buildings, {paths}).plan.paths

    expect(readPathsOn(1)).toEqual([])
    expect(readPathsOn(2)).toEqual([paths[0]])
    expect(readPathsOn(3)).toEqual([paths[0], paths[1]])
    expect(readPathsOn(4)).toEqual(paths)
    expect(
      showOn(4, ideas.slice(3), buildings.slice(3), {paths}).plan.paths
    ).toEqual([paths[0], paths[2]])
  })
})
