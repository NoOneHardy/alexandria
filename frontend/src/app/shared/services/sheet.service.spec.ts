import {Location} from '@angular/common'
import {Component} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter, Router} from '@angular/router'
import {RouterTestingHarness} from '@angular/router/testing'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {SheetService} from './sheet.service'

@Component({template: ''})
class EmptyPageComponent {}

describe('SheetService', () => {
  let sheets: SheetService
  let router: Router

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {path: 'capture', outlet: 'sheet', component: EmptyPageComponent},
          {path: '**', component: EmptyPageComponent}
        ])
      ]
    })
    sheets = TestBed.inject(SheetService)
    router = TestBed.inject(Router)
    // The harness leaves out what the app does at its start: following Back.
    router.setUpLocationChangeListener()
  })

  it('opens a sheet beside the screen it covers and goes back to it', async () => {
    await RouterTestingHarness.create('/problems/kettle?view=street')

    await sheets.open('capture')
    expect(router.url).toBe('/problems/kettle(sheet:capture)?view=street')

    await sheets.close()
    expect(router.url).toBe('/problems/kettle?view=street')
  })

  it('waits for an open sheet to close, and for nothing without one', async () => {
    await RouterTestingHarness.create('/ideas')
    await sheets.waitUntilClosed()
    await sheets.open('capture')
    let closed = false
    const waiting = sheets.waitUntilClosed().then(() => {
      closed = true
    })
    await Promise.resolve()
    expect(closed).toBe(false)

    await sheets.close()
    await waiting

    expect(closed).toBe(true)
  })

  it('goes back once, however often the sheet is told to close', async () => {
    await RouterTestingHarness.create('/problems')
    await router.navigateByUrl('/ideas')
    await sheets.open('capture')
    const back = vi.spyOn(TestBed.inject(Location), 'back')

    await Promise.all([sheets.close(), sheets.close()])

    expect(back).toHaveBeenCalledOnce()
    expect(router.url).toBe('/ideas')
  })

  it('leaves a sheet that was opened by its address without a step back', async () => {
    await RouterTestingHarness.create('/ideas(sheet:capture)')

    await sheets.close()

    expect(router.url).toBe('/ideas')
  })

  it.each([
    {url: '/ideas', covered: true},
    {url: '/ideas(sheet:capture)', covered: true},
    {url: '/ideas/kettle(sheet:capture)', covered: false}
  ])('knows whether $url shows the Ideas', async ({url, covered}) => {
    await RouterTestingHarness.create(url)

    expect(sheets.covers('ideas')).toBe(covered)
  })
})
