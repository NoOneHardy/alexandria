import {Component} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter, Router} from '@angular/router'
import {beforeEach, describe, expect, it} from 'vitest'
import {IdeaListViewService} from './idea-list-view.service'
import {KEEPS_LIST_SCROLL_POSITION} from './keeps-list-scroll-position'

@Component({template: ''})
class PageComponent {}

describe('IdeaListViewService', () => {
  let view: IdeaListViewService

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {path: 'ideas', component: PageComponent},
          {
            path: 'ideas/:ideaId',
            component: PageComponent,
            data: {[KEEPS_LIST_SCROLL_POSITION]: true}
          },
          {path: 'problems', component: PageComponent}
        ])
      ]
    })
    view = TestBed.inject(IdeaListViewService)
  })

  function search(text: string): void {
    view.filter.update((filter) => ({...filter, search: text}))
  }

  it('shows what needs the person until a group is chosen', () => {
    expect(view.shownGroup()).toBe('needs-you')
    search('kettle')
    search('')
    expect(view.shownGroup()).toBe('needs-you')

    view.chooseGroup('other')

    expect(view.shownGroup()).toBe('other')
  })

  it('shows all groups once a search starts and the earlier group when it ends', () => {
    view.chooseGroup('shaped')

    search('k')
    expect(view.shownGroup()).toBe('all')
    search('kettle')
    expect(view.shownGroup()).toBe('all')

    search('  ')
    expect(view.shownGroup()).toBe('shaped')
  })

  it('keeps a group that was chosen during a search, also when the search ends', () => {
    view.chooseGroup('shaped')
    search('kettle')

    view.chooseGroup('other')
    search('kettle lamp')
    expect(view.shownGroup()).toBe('other')

    search('')
    expect(view.shownGroup()).toBe('other')
  })

  it('goes back to the group from before the search when all groups are chosen again', () => {
    view.chooseGroup('shaped')
    search('kettle')
    view.chooseGroup('other')
    view.chooseGroup('all')

    search('')

    expect(view.shownGroup()).toBe('shaped')
  })

  it('shows all groups for the Ideas of a Problem, and the earlier group afterwards', () => {
    view.chooseGroup('shaped')

    view.showIdeasOfProblem('tea')
    expect(view.filter()).toEqual({search: '', ideaType: '', problemId: 'tea'})
    expect(view.shownGroup()).toBe('all')

    view.clearSearchAndFilters()
    expect(view.shownGroup()).toBe('shaped')
  })

  it('shows all groups for the Ideas of a Problem also when a search had one group chosen', () => {
    view.filter.set({search: 'kettle', ideaType: 'business', problemId: ''})
    view.chooseGroup('other')

    view.showIdeasOfProblem('tea')

    expect(view.filter()).toEqual({search: '', ideaType: '', problemId: 'tea'})
    expect(view.shownGroup()).toBe('all')
  })

  it('says whether a search or a filter is set', () => {
    expect(view.isFiltered()).toBe(false)

    search(' ')
    expect(view.isFiltered()).toBe(false)

    for (const filter of [
      {search: 'kettle'},
      {ideaType: 'business' as const},
      {problemId: 'cold-tea'}
    ]) {
      view.clearSearchAndFilters()
      view.filter.update((current) => ({...current, ...filter}))
      expect(view.isFiltered()).toBe(true)
    }
  })

  it('clears the search and the filters and shows the earlier group again', () => {
    view.chooseGroup('shaped')
    view.filter.set({search: 'kettle', ideaType: 'business', problemId: 'tea'})

    view.clearSearchAndFilters()

    expect(view.filter()).toEqual({search: '', ideaType: '', problemId: ''})
    expect(view.isFiltered()).toBe(false)
    expect(view.shownGroup()).toBe('shaped')
  })

  describe('the scroll position of the list', () => {
    let router: Router

    beforeEach(async () => {
      router = TestBed.inject(Router)
      await router.navigateByUrl('/ideas')
    })

    async function leaveListFor(url: string): Promise<void> {
      view.rememberScrollPosition(640)
      await router.navigateByUrl(url)
    }

    it('is kept on the way to an Idea and back, and handed out once', async () => {
      await leaveListFor('/ideas/kettle')
      await router.navigateByUrl('/ideas/teapot')

      expect(view.takeScrollPosition()).toBe(640)
      expect(view.takeScrollPosition()).toBe(0)
    })

    it('is the top after any page that is no Idea', async () => {
      await leaveListFor('/problems')

      expect(view.takeScrollPosition()).toBe(0)
    })

    it('is the top when another page lay between the Idea and the list', async () => {
      await leaveListFor('/ideas/kettle')
      await router.navigateByUrl('/problems')

      expect(view.takeScrollPosition()).toBe(0)
    })
  })
})
