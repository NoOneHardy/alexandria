import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../../shared/testing/build-idea'
import {VillageCardComponent} from './village-card.component'

const SHAPED = buildIdea({id: 'kettle', stage: 'shaped'})
const OTHER = buildIdea({id: 'song', ideaType: 'other', stage: null})

describe('VillageCardComponent', () => {
  it.each<[string, Idea, Idea | undefined, unknown]>([
    ['today', SHAPED, undefined, {shown: 'Shaped', today: null}],
    [
      'on a day it was in another stage',
      SHAPED,
      {...SHAPED, stage: 'explored'},
      {shown: 'Explored then', today: 'Shaped'}
    ],
    [
      'on a day it was in the same stage',
      SHAPED,
      SHAPED,
      {shown: 'Shaped then', today: null}
    ],
    ['outside the Lifecycle', OTHER, OTHER, null]
  ])('says the stage of an Idea %s', (_when, idea, ideaThen, stage) => {
    TestBed.configureTestingModule({providers: [provideRouter([])]})
    const {componentRef} = TestBed.createComponent(VillageCardComponent)
    componentRef.setInput('idea', idea)
    componentRef.setInput('ideaThen', ideaThen)
    componentRef.setInput('neighbourhood', undefined)
    componentRef.setInput('need', undefined)
    const card = componentRef.instance as unknown as {stage: Signal<unknown>}

    expect(card.stage()).toEqual(stage)
  })
})
