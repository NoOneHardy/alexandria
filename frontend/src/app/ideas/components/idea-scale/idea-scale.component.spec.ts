import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildIdea} from '../../../shared/testing/build-idea'
import {IdeaScaleComponent} from './idea-scale.component'

interface ScalePanel {
  choices: Signal<{scale: Scale; form: BuildingForm}[]>
  scaleForm: FieldTree<{scale: Scale | null}>
}

describe('IdeaScaleComponent', () => {
  let fixture: ComponentFixture<IdeaScaleComponent>
  let panel: ScalePanel
  let chosen: Scale[]

  beforeEach(() => {
    chosen = []
    fixture = TestBed.createComponent(IdeaScaleComponent)
    fixture.componentInstance.chosen.subscribe((scale) => chosen.push(scale))
    panel = fixture.componentInstance as unknown as ScalePanel
  })

  function showIdea(idea: Partial<Idea>): void {
    fixture.componentRef.setInput('idea', buildIdea({id: 'kettle', ...idea}))
  }

  it.each<Partial<Idea>>([
    {stage: 'spark'},
    {stage: 'explored'},
    {stage: 'shaped', scale: 'large'},
    {stage: 'shelved', shelvedFrom: 'explored'},
    {stage: null, ideaType: 'other'}
  ])(
    'shows each Scale as the Building a Shaped Idea gets, for an Idea with %o',
    (idea) => {
      showIdea(idea)

      expect(panel.choices()).toEqual([
        {scale: 'small', form: 'hut'},
        {scale: 'large', form: 'supermarket'}
      ])
    }
  )

  it.each<{idea: Partial<Idea>; forms: BuildingForm[]}>([
    {
      idea: {stage: 'ready', scale: 'small'},
      forms: ['house', 'skyscraper']
    },
    {
      idea: {stage: 'graduated', scale: 'large'},
      forms: ['mansion', 'tower-complex']
    },
    {
      idea: {stage: 'shelved', shelvedFrom: 'ready', scale: 'small'},
      forms: ['house', 'skyscraper']
    }
  ])(
    'shows each Scale as the Building the Idea would be right now, for $idea',
    ({idea, forms}) => {
      showIdea(idea)

      expect(panel.choices().map(({form}) => form)).toEqual(forms)
    }
  )

  function mark(scale: Scale): void {
    panel.scaleForm.scale().value.set(scale)
    TestBed.tick()
  }

  it('marks the Scale the Idea has', () => {
    showIdea({scale: 'large'})
    TestBed.tick()

    expect(panel.scaleForm.scale().value()).toBe('large')
    expect(chosen).toEqual([])
  })

  it('marks no Scale while the Idea has none', () => {
    showIdea({scale: null})
    TestBed.tick()

    expect(panel.scaleForm.scale().value()).toBeNull()
    expect(chosen).toEqual([])
  })

  it('hands back a Scale the Idea does not have yet, at once', () => {
    showIdea({scale: 'small'})
    TestBed.tick()

    mark('large')

    expect(chosen).toEqual(['large'])
  })

  it('hands nothing back for the Scale the Idea already has', () => {
    showIdea({scale: 'small'})
    TestBed.tick()

    mark('small')

    expect(chosen).toEqual([])
  })

  it('hands nothing back when the saved Scale arrives', () => {
    showIdea({scale: 'small'})
    TestBed.tick()
    mark('large')

    showIdea({scale: 'large'})
    TestBed.tick()

    expect(chosen).toEqual(['large'])
  })

  it('moves the mark back to the saved Scale when the choice was not saved', () => {
    showIdea({scale: 'small'})
    TestBed.tick()
    mark('large')

    fixture.componentInstance.undoChoice()
    TestBed.tick()

    expect(panel.scaleForm.scale().value()).toBe('small')
    expect(chosen).toEqual(['large'])
  })
})
