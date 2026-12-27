import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestPlan} from '../testing/build-test-plan'
import {countDayOf} from '../testing/count-day-of'
import {createVillageTimeline} from './create-village-timeline'

const NOW = new Date(2026, 11, 22, 9)
const KETTLE_PLAN = buildTestPlan({
  buildings: [buildTestBuilding('kettle', 'brick', 0, 0)]
})
const CAPTURED = {kind: 'captured', body: 'Tea stays warm'} as const

function atNoon(month: number, date: number): string {
  return new Date(2026, month - 1, date, 12).toISOString()
}

function buildKettle(contributions: Parameters<typeof buildContribution>[0][]) {
  return buildIdea({
    id: 'kettle',
    title: 'Kettle',
    contributions: contributions.map(buildContribution)
  })
}

function createKettleTimeline(
  contributions: Parameters<typeof buildContribution>[0][]
) {
  return createVillageTimeline(
    KETTLE_PLAN,
    new Map([['kettle', buildKettle(contributions)]]),
    NOW
  )
}

describe('createVillageTimeline', () => {
  it('reaches from the first change to today and says what each one did', () => {
    const timeline = createKettleTimeline([
      {...CAPTURED, createdAt: atNoon(12, 1)},
      {kind: 'note', body: 'It sings', createdAt: atNoon(12, 2)},
      {kind: 'stage-changed', body: 'explored', createdAt: atNoon(12, 3)},
      {kind: 'stage-changed', body: 'shelved', createdAt: atNoon(12, 4)},
      {kind: 'scale-set', body: 'large', createdAt: atNoon(12, 5)},
      {
        kind: 'graduated',
        body: 'https://example.com',
        createdAt: atNoon(12, 6)
      }
    ])

    expect(timeline).toEqual({
      firstDay: countDayOf(12, 1),
      today: countDayOf(12, 22),
      changedDays: [1, 3, 4, 5, 6].map((date) => countDayOf(12, date)),
      changes: [
        {day: countDayOf(12, 1), text: 'Kettle was captured'},
        {day: countDayOf(12, 3), text: 'Kettle became Explored'},
        {day: countDayOf(12, 4), text: 'Kettle was shelved'},
        {day: countDayOf(12, 6), text: 'Kettle became Graduated'}
      ]
    })
  })

  it('orders the changes of several Ideas by their time', () => {
    const timeline = createVillageTimeline(
      buildTestPlan({
        buildings: [
          buildTestBuilding('late', 'brick', 0, 0),
          buildTestBuilding('early', 'brick', 3, 0)
        ]
      }),
      new Map(
        [
          {id: 'late', hour: 15},
          {id: 'early', hour: 8}
        ].map(({id, hour}) => [
          id,
          buildIdea({
            id,
            title: id,
            contributions: [
              buildContribution({
                ...CAPTURED,
                createdAt: new Date(2026, 11, 1, hour).toISOString()
              })
            ]
          })
        ])
      ),
      NOW
    )

    expect(timeline?.changes.map(({text}) => text)).toEqual([
      'early was captured',
      'late was captured'
    ])
  })

  it('names the arrival of an Idea from a Merge once, whatever it was merged from', () => {
    const timeline = createKettleTimeline([
      {...CAPTURED, createdAt: atNoon(12, 1)},
      {kind: 'merged', body: 'Teapot', createdAt: atNoon(12, 1)},
      {kind: 'merged', body: 'Mug', createdAt: atNoon(12, 1)}
    ])

    expect(timeline?.changes).toEqual([
      {day: countDayOf(12, 1), text: 'Kettle came from a Merge'}
    ])
  })

  it('leaves out Ideas without a Building, such as merged originals', () => {
    const timeline = createVillageTimeline(
      KETTLE_PLAN,
      new Map([
        [
          'teapot',
          buildIdea({
            id: 'teapot',
            contributions: [
              buildContribution({...CAPTURED, createdAt: atNoon(12, 1)})
            ]
          })
        ]
      ]),
      NOW
    )

    expect(timeline).toBeNull()
  })

  it('starts with the first change that has a date', () => {
    const timeline = createKettleTimeline([
      {...CAPTURED, createdAt: null},
      {kind: 'stage-changed', body: 'explored', createdAt: atNoon(12, 3)}
    ])

    expect(timeline).toMatchObject({
      firstDay: countDayOf(12, 3),
      changes: [{text: 'Kettle became Explored'}]
    })
  })

  it.each([
    ['everything was captured today', atNoon(12, 22)],
    ['the only change is ahead of this clock', atNoon(12, 23)],
    ['no Contribution has a date', null]
  ])('is missing when %s', (_when, createdAt) => {
    expect(createKettleTimeline([{...CAPTURED, createdAt}])).toBeNull()
  })
})
