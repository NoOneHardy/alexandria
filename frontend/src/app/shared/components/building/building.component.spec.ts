import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {BuildingComponent} from './building.component'

const KETTLE_ADDRESS = 'github.com'
const KETTLE_LABEL = 'Software, Ready'

interface BuildingDrawing {
  drawingGroups: Signal<
    {address: string | null; label: string | null; drawings: object[]}[]
  >
}

describe('BuildingComponent', () => {
  let fixture: ComponentFixture<BuildingComponent>
  let building: BuildingDrawing

  beforeEach(() => {
    fixture = TestBed.createComponent(BuildingComponent)
    fixture.componentRef.setInput('form', 'house')
    fixture.componentRef.setInput('ideaType', 'software')
    building = fixture.componentInstance as unknown as BuildingDrawing
  })

  function listAddresses(): (string | null)[] {
    return building.drawingGroups().map(({address}) => address)
  }

  function listDrawings(): object[][] {
    return building.drawingGroups().map(({drawings}) => drawings)
  }

  it('draws the Building solid and alone unless it is told otherwise', () => {
    expect(listDrawings()).toEqual([[{form: 'house', state: 'solid'}]])
  })

  it.each(['dashed', 'merged', 'shelved'] as const)(
    'draws the Building %s when its state says so',
    (state) => {
      fixture.componentRef.setInput('form', 'brick')
      fixture.componentRef.setInput('state', state)

      expect(listDrawings()).toEqual([[{form: 'brick', state}]])
    }
  )

  it('draws every next form as a dashed outline beside the Building, whatever state the Building has', () => {
    fixture.componentRef.setInput('state', 'shelved')
    fixture.componentRef.setInput('nextForms', ['hut', 'supermarket'])

    expect(listDrawings()).toEqual([
      [{form: 'house', state: 'shelved'}],
      [
        {form: 'hut', state: 'dashed'},
        {form: 'supermarket', state: 'dashed'}
      ]
    ])
  })

  it('names only the Building for screen readers, so that the outlines beside it are not read out as well', () => {
    fixture.componentRef.setInput('label', KETTLE_LABEL)
    fixture.componentRef.setInput('nextForms', ['mansion'])

    expect(building.drawingGroups().map(({label}) => label)).toEqual([
      KETTLE_LABEL,
      null
    ])
  })

  it('has no plate without an address', () => {
    fixture.componentRef.setInput('nextForms', ['mansion'])

    expect(listAddresses()).toEqual([null, null])
  })

  it('puts the plate below the Building when no next form stands beside it', () => {
    fixture.componentRef.setInput('address', KETTLE_ADDRESS)

    expect(listAddresses()).toEqual([KETTLE_ADDRESS])
  })

  it('puts the plate below the dashed outline of the next form, where the Idea is going', () => {
    fixture.componentRef.setInput('address', KETTLE_ADDRESS)
    fixture.componentRef.setInput('nextForms', ['mansion'])

    expect(listAddresses()).toEqual([null, KETTLE_ADDRESS])
  })
})
