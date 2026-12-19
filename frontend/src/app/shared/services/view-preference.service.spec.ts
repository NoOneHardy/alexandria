import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {ViewPreferenceService} from './view-preference.service'

describe('ViewPreferenceService', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('starts in the Village when no view was chosen yet', () => {
    expect(TestBed.inject(ViewPreferenceService).readStartUrl()).toBe(
      '/village'
    )
  })

  it('starts in the list once it was chosen', () => {
    const preference = TestBed.inject(ViewPreferenceService)

    preference.remember('list')

    expect(preference.readStartUrl()).toBe('/ideas')
  })

  it('starts in the Village again once it was chosen after the list', () => {
    const preference = TestBed.inject(ViewPreferenceService)

    preference.remember('list')
    preference.remember('village')

    expect(preference.readStartUrl()).toBe('/village')
  })

  it('starts in the view an earlier visit chose', () => {
    TestBed.inject(ViewPreferenceService).remember('list')
    TestBed.resetTestingModule()

    expect(TestBed.inject(ViewPreferenceService).readStartUrl()).toBe('/ideas')
  })

  it('starts in the Village when the saved view is unknown', () => {
    localStorage.setItem('alexandria-view', 'map')

    expect(TestBed.inject(ViewPreferenceService).readStartUrl()).toBe(
      '/village'
    )
  })
})
