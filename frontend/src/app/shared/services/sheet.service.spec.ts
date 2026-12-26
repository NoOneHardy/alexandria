import {Location} from '@angular/common'
import {Component, computed} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {NavigationEnd, provideRouter, Router} from '@angular/router'
import {RouterTestingHarness} from '@angular/router/testing'
import {filter, firstValueFrom} from 'rxjs'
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
          {
            path: 'capture/ideas/:ideaId',
            outlet: 'sheet',
            component: EmptyPageComponent
          },
          {
            path: 'add-problem',
            outlet: 'sheet',
            component: EmptyPageComponent
          },
          {
            path: 'add-problem/problems/:problemId',
            outlet: 'sheet',
            component: EmptyPageComponent
          },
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
    const back = vi.spyOn(TestBed.inject(Location), 'historyGo')

    await Promise.all([sheets.close(), sheets.close()])

    expect(back).toHaveBeenCalledOnce()
    expect(router.url).toBe('/ideas')
  })

  it('leaves a sheet that was opened by its address without a step back', async () => {
    await RouterTestingHarness.create('/ideas(sheet:capture)')

    await sheets.close()

    expect(router.url).toBe('/ideas')
  })

  it('goes from an Idea inside the sheet back to the sheet, and then to the screen', async () => {
    await RouterTestingHarness.create('/problems?view=street')
    await sheets.open('capture')

    await sheets.openInside('capture', ['ideas', 'kettle'])
    expect(router.url).toBe('/problems(sheet:capture/ideas/kettle)?view=street')

    await sheets.closeInside('capture')
    expect(router.url).toBe('/problems(sheet:capture)?view=street')

    await sheets.close()
    expect(router.url).toBe('/problems?view=street')
  })

  it('closes the whole sheet at once, also with an Idea open inside it', async () => {
    await RouterTestingHarness.create('/problems')
    await sheets.open('capture')
    await sheets.openInside('capture', ['ideas', 'kettle'])

    await sheets.close()

    expect(router.url).toBe('/problems')
  })

  it('leaves the whole sheet for another page, from which Back leads to the screen', async () => {
    await RouterTestingHarness.create('/ideas')
    await sheets.open('add-problem')
    await sheets.openInside('add-problem', ['problems', 'tea'])

    await sheets.closeAndOpen(['/problems', 'tea'])
    expect(router.url).toBe('/problems/tea')

    const left = firstValueFrom(
      router.events.pipe(filter((event) => event instanceof NavigationEnd))
    )
    TestBed.inject(Location).back()
    await left
    expect(router.url).toBe('/ideas')
  })

  it('goes back once from an Idea inside the sheet, however often it is told to', async () => {
    await RouterTestingHarness.create('/problems')
    await sheets.open('capture')
    await sheets.openInside('capture', ['ideas', 'kettle'])

    await Promise.all([
      sheets.closeInside('capture'),
      sheets.closeInside('capture')
    ])

    expect(router.url).toBe('/problems(sheet:capture)')
  })

  it('leaves an Idea that was opened by its address for the sheet, and that without a step back', async () => {
    await RouterTestingHarness.create('/ideas(sheet:capture/ideas/kettle)')

    await sheets.closeInside('capture')
    expect(router.url).toBe('/ideas(sheet:capture)')

    await sheets.openInside('capture', ['ideas', 'kettle'])
    await sheets.closeInside('capture')
    expect(router.url).toBe('/ideas(sheet:capture)')

    await sheets.close()
    expect(router.url).toBe('/ideas')
  })

  it.each([
    {url: '/', path: ''},
    {url: '/ideas', path: 'ideas'},
    {url: '/ideas(sheet:capture)', path: 'ideas'},
    {url: '/ideas/kettle(sheet:capture)', path: 'ideas/kettle'}
  ])('knows that the screen of $url is $path', async ({url, path}) => {
    await RouterTestingHarness.create(url)

    expect(sheets.getScreenPath()).toBe(path)
  })

  it('tells whoever asked for the path of the screen about the next one', async () => {
    const harness = await RouterTestingHarness.create('/ideas')
    const path = computed(() => sheets.getScreenPath())
    expect(path()).toBe('ideas')

    await harness.navigateByUrl('/problems')

    expect(path()).toBe('problems')
  })
})
