import {Dialog, type DialogRef} from '@angular/cdk/dialog'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import {provideRouter, Router} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {StreetIdea} from '@alexandria/common/street-idea-schema'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {DraftService} from '../../../shared/services/draft.service'
import type {FormsService} from '../../../shared/services/forms.service'
import {IdeaListViewService} from '../../../shared/services/idea-list-view.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {MessageService} from '../../../shared/services/message.service'
import {ProblemsService} from '../../../shared/services/problems.service'
import {SuggestedProblemTitleService} from '../../../shared/services/suggested-problem-title.service'
import {buildIdea} from '../../../shared/testing/build-idea'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {ProblemGroup} from '../../models/problem-group'
import type {GroupOfProblems} from '../../models/group-of-problems'
import type {DeletionOutcome} from '../../models/deletion-outcome'
import type {TakenTitle} from '../../models/taken-title'
import type {ProblemStreet} from '../../../shared/models/problem-street'
import {buildProblem} from '../../../shared/testing/build-problem'
import {buildStreetIdea} from '../../../shared/testing/build-street-idea'
import {ProblemListComponent} from './problem-list.component'

const ATTIC = buildProblem({
  id: 'attic',
  title: 'Attic is damp',
  statement: 'Boxes in the attic go mouldy'
})
const LAMP = buildProblem({
  id: 'lamp',
  title: 'Bright lamp',
  statement: 'The lamp is too bright at bedtime'
})
const TEA = buildProblem({
  id: 'tea',
  title: 'Cold tea',
  statement: 'Tea goes cold before anyone drinks it'
})
const LINKED_TEA = {id: TEA.id, title: TEA.title, statement: TEA.statement}
const LINKED_ATTIC = {
  id: ATTIC.id,
  title: ATTIC.title,
  statement: ATTIC.statement
}
const LINKED_LAMP = {id: LAMP.id, title: LAMP.title, statement: LAMP.statement}
const KETTLE = buildStreetIdea({id: 'kettle', problems: [LINKED_TEA]})
const MERGED_DIMMER = buildStreetIdea({
  id: 'dimmer',
  mergedIntoTitle: 'Night light',
  problems: [LINKED_LAMP]
})
const VERSION_CONFLICT = {
  type: 'about:blank',
  title: 'Version conflict',
  status: 409
}
const PROBLEM_TITLE_TAKEN = {
  type: '/problems/problem-title-taken',
  title: 'Problem Title taken',
  status: 409
}

const OPEN_PROPOSALS_URL = '/api/proposals?state=open'

interface ProblemList {
  forms: FormsService
  streets: Signal<ProblemStreet[] | null>
  loadFailed: Signal<boolean>
  search: FieldTree<string>
  group: Signal<ProblemGroup>
  groups: Signal<GroupOfProblems[]>
  listedStreets: Signal<ProblemStreet[]>
  matchCountOutsideGroup: Signal<number>
  shownStreet: Signal<ProblemStreet | undefined>
  problemGone: Signal<boolean>
  justAddedId: Signal<string | null>
  similarProblems: Signal<Problem[]>
  loadStreets: () => Promise<void>
  showGroup: (group: ProblemGroup) => void
  clearSearch: () => void
  startAdding: (title?: string) => void
  pinShownProblem: () => void
  takenTitle: Signal<TakenTitle | null>
  otherProblems: Signal<Problem[]>
  rename: (title: string) => Promise<boolean>
  linkIdea: (idea: Idea) => Promise<boolean>
  justLinkedId: Signal<string | null>
  rewrite: (statement: string) => Promise<boolean>
  delete: (returnFocusTo: HTMLElement) => Promise<void>
}

interface DeleteProblem {
  linkedIdeas: Signal<StreetIdea[]>
  mergedCount: Signal<number>
  linkedMeanwhile: Signal<boolean>
  linkedNotLoaded: Signal<boolean>
  lastOutcome: Signal<DeletionOutcome | null>
  deleting: Signal<boolean>
  delete: () => Promise<void>
  loadLinkedIdeas: () => Promise<void>
}

describe('ProblemListComponent', () => {
  let fixture: ComponentFixture<ProblemListComponent>
  let list: ProblemList
  let http: HttpTestingController
  let router: Router

  const answerLoad = async (
    problems: Problem[] = [TEA, ATTIC, LAMP],
    ideas: StreetIdea[] = [KETTLE, MERGED_DIMMER]
  ): Promise<void> => {
    flushResponse(http.expectOne('/api/problems'), problems)
    flushResponse(http.expectOne('/api/ideas'), ideas)
    flushResponse(http.expectOne(OPEN_PROPOSALS_URL), [])
    await settle()
    TestBed.tick()
  }

  const open = (problemId: string | undefined): void => {
    fixture.componentRef.setInput('problemId', problemId)
    TestBed.tick()
  }

  const searchFor = (text: string): void => {
    list.search().value.set(text)
    TestBed.tick()
  }

  // As the form does that opens over the page.
  const addProblem = (problem: Problem, withIdea = false): void => {
    TestBed.inject(ProblemsService).acknowledgeAddition({problem, withIdea})
    TestBed.tick()
  }

  const listTitles = (streets: ProblemStreet[]): string[] =>
    streets.map(({problem}) => problem.title)

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{path: 'add-problem', outlet: 'sheet', children: []}])
      ]
    })
    fixture = TestBed.createComponent(ProblemListComponent)
    list = fixture.componentInstance as unknown as ProblemList
    http = TestBed.inject(HttpTestingController)
    router = TestBed.inject(Router)
    TestBed.tick()
  })

  describe('loading', () => {
    it('has no Problems until the first load answers', async () => {
      expect(list.streets()).toBeNull()

      await answerLoad()

      expect(listTitles(list.listedStreets())).toEqual([
        'Attic is damp',
        'Bright lamp',
        'Cold tea'
      ])
    })

    it('says that the Problems are not loaded, and loads them on another try', async () => {
      flushResponse(http.expectOne('/api/problems'), null, 500)
      http.expectOne('/api/ideas').flush([])
      http.expectOne(OPEN_PROPOSALS_URL).flush([])
      await settle()
      expect(list.loadFailed()).toBe(true)
      expect(list.streets()).toBeNull()

      const loading = list.loadStreets()
      expect(list.loadFailed()).toBe(false)
      await answerLoad([TEA], [])
      await loading

      expect(listTitles(list.listedStreets())).toEqual(['Cold tea'])
    })

    it('loads again for a Problem that is added while the Problems are not loaded', async () => {
      const added = buildProblem({id: 'new', title: 'Zips get stuck'})
      flushResponse(http.expectOne('/api/problems'), null, 500)
      http.expectOne('/api/ideas').flush([])
      http.expectOne(OPEN_PROPOSALS_URL).flush([])
      await settle()

      addProblem(added)
      expect(list.streets()).toBeNull()
      await answerLoad([TEA, added], [])

      expect(list.shownStreet()?.problem).toEqual(added)
    })

    it('keeps the newest load when an older one answers last', async () => {
      const olderProblems = http.expectOne('/api/problems')
      const olderIdeas = http.expectOne('/api/ideas')
      const olderProposals = http.expectOne(OPEN_PROPOSALS_URL)
      void list.loadStreets()
      await answerLoad([TEA, LAMP], [])
      flushResponse(olderProblems, [TEA])
      flushResponse(olderIdeas, [])
      flushResponse(olderProposals, [])
      await settle()

      expect(listTitles(list.listedStreets())).toEqual([
        'Bright lamp',
        'Cold tea'
      ])
    })
  })

  describe('groups and search', () => {
    beforeEach(async () => {
      await answerLoad()
    })

    it('counts all Problems and those with no Ideas yet, merged originals not counting as Ideas', () => {
      expect(
        list.groups().map(({label, streets}) => [label, streets.length])
      ).toEqual([
        ['All Problems', 3],
        ['No Ideas yet', 2]
      ])

      list.showGroup('no-ideas')

      expect(listTitles(list.listedStreets())).toEqual([
        'Attic is damp',
        'Bright lamp'
      ])
    })

    it('searches both groups and keeps their counts', () => {
      searchFor('go')

      expect(list.groups().map(({streets}) => listTitles(streets))).toEqual([
        ['Attic is damp', 'Cold tea'],
        ['Attic is damp']
      ])
    })

    it('counts the matches outside the group only when the group holds none of them', () => {
      list.showGroup('no-ideas')
      searchFor('go')
      expect(list.matchCountOutsideGroup()).toBe(0)

      searchFor('cold')
      expect(list.listedStreets()).toEqual([])
      expect(list.matchCountOutsideGroup()).toBe(1)

      searchFor('nothing like this')
      expect(list.matchCountOutsideGroup()).toBe(0)
    })

    it('goes back to all Problems when the search is cleared', () => {
      list.showGroup('no-ideas')
      searchFor('cold')

      list.clearSearch()

      expect(list.search().value()).toBe('')
      expect(list.group()).toBe('all')
      expect(listTitles(list.listedStreets())).toEqual([
        'Attic is damp',
        'Bright lamp',
        'Cold tea'
      ])
    })

    it('has no matches outside the group while nothing is searched', async () => {
      list.showGroup('no-ideas')
      void list.loadStreets()
      await answerLoad([TEA], [KETTLE])

      expect(list.listedStreets()).toEqual([])
      expect(list.matchCountOutsideGroup()).toBe(0)
    })
  })

  describe('the shown Problem', () => {
    beforeEach(async () => {
      await answerLoad()
    })

    it('is the first of the list until one is opened', () => {
      expect(list.shownStreet()?.problem).toEqual(ATTIC)

      searchFor('lamp')
      expect(list.shownStreet()?.problem).toEqual(LAMP)

      open(TEA.id)
      expect(list.shownStreet()?.problem).toEqual(TEA)
    })

    it('stays the opened one when the address names none any more', () => {
      open(TEA.id)
      open(undefined)

      expect(list.shownStreet()?.problem).toEqual(TEA)
    })

    it('stays the one someone acted on when it is no longer the first of the list', async () => {
      list.pinShownProblem()
      void list.loadStreets()
      await answerLoad([{...ATTIC, title: 'Wet attic'}, LAMP, TEA])

      expect(list.listedStreets().at(0)?.problem).toEqual(LAMP)
      expect(list.shownStreet()?.problem.title).toBe('Wet attic')
    })

    it('gives way to the first of the list when the search no longer lists it', () => {
      list.pinShownProblem()

      searchFor('lamp')

      expect(list.shownStreet()?.problem).toEqual(LAMP)
    })

    it('leaves the address of an opened Problem that the group no longer lists', () => {
      const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true)
      open(TEA.id)

      searchFor('tea')
      expect(navigate).not.toHaveBeenCalled()

      searchFor('')
      list.showGroup('no-ideas')
      TestBed.tick()

      expect(navigate).toHaveBeenCalledWith('/problems', {replaceUrl: true})
    })

    it('keeps the address of an opened Problem while the list is empty', () => {
      const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true)
      open(TEA.id)

      searchFor('nothing like this')

      expect(navigate).not.toHaveBeenCalled()
    })

    it('is gone when the address names a Problem that is not there', () => {
      expect(list.problemGone()).toBe(false)

      open('deleted-problem')

      expect(list.problemGone()).toBe(true)
    })

    it('is not gone while the Problems are still loading', () => {
      void list.loadStreets()
      const reloading = TestBed.createComponent(ProblemListComponent)
      reloading.componentRef.setInput('problemId', 'deleted-problem')
      TestBed.tick()

      expect(
        (reloading.componentInstance as unknown as ProblemList).problemGone()
      ).toBe(false)
    })
  })

  it('lays an Idea captured over the page on the street of its Problem', async () => {
    await answerLoad()
    open(LAMP.id)
    TestBed.inject(IdeasService).acknowledgeCapture('dimmer')
    TestBed.tick()

    expect(list.justLinkedId()).toBe('dimmer')
    http.expectOne('/api/problems')
  })

  describe('adding', () => {
    beforeEach(async () => {
      await answerLoad()
    })

    it('shows the added Problem at once', async () => {
      const added = buildProblem({id: 'new', title: 'Zips get stuck'})
      addProblem(added)

      expect(list.shownStreet()?.problem).toEqual(added)
      expect(list.justAddedId()).toBe(added.id)
      await answerLoad([TEA, ATTIC, LAMP, added])
      expect(listTitles(list.listedStreets()).at(-1)).toBe('Zips get stuck')
    })

    it('keeps the added Problem when a load from before answers after the reload', async () => {
      const added = buildProblem({id: 'new', title: 'Zips get stuck'})
      void list.loadStreets()
      const olderProblems = http.expectOne('/api/problems')
      const olderIdeas = http.expectOne('/api/ideas')
      const olderProposals = http.expectOne(OPEN_PROPOSALS_URL)
      addProblem(added)
      await answerLoad([TEA, ATTIC, LAMP, added])
      flushResponse(olderProblems, [TEA, ATTIC, LAMP])
      flushResponse(olderIdeas, [KETTLE, MERGED_DIMMER])
      flushResponse(olderProposals, [])
      await settle()

      expect(listTitles(list.listedStreets())).toContain('Zips get stuck')
    })

    it('clears a search that would hide the added Problem, and keeps one that finds it', () => {
      searchFor('zips')
      addProblem(buildProblem({id: 'zips', title: 'Zips get stuck'}))
      expect(list.search().value()).toBe('zips')

      const door = buildProblem({id: 'door', title: 'Squeaky door'})
      addProblem(door)

      expect(list.search().value()).toBe('')
      expect(list.shownStreet()?.problem).toEqual(door)
    })

    it('stays on the shown Problem when another one was added on the way to an Idea', async () => {
      open(LAMP.id)
      const added = buildProblem({id: 'new', title: 'Zips get stuck'})
      addProblem(added, true)
      await answerLoad([TEA, ATTIC, LAMP, added])

      expect(list.shownStreet()?.problem).toEqual(LAMP)
      expect(list.justAddedId()).toBeNull()
      expect(listTitles(list.listedStreets())).toContain('Zips get stuck')
    })

    it('hands the Title that was searched for to the form', async () => {
      list.startAdding('Squeaky door')
      await settle()

      expect(router.url).toBe('/(sheet:add-problem)')
      expect(TestBed.inject(SuggestedProblemTitleService).take()).toBe(
        'Squeaky door'
      )
    })

    it('names the Problems similar to a search that finds nothing', () => {
      searchFor('cold tea again')

      expect(list.listedStreets()).toEqual([])
      expect(list.similarProblems()).toEqual([TEA])
    })
  })

  describe('changing the shown Problem', () => {
    const TITLE_KEY = 'attic:title'
    const STATEMENT_KEY = 'attic:statement'
    let forms: FormsService
    let messages: MessageService

    const renameTo = (title: string): Promise<boolean> =>
      forms.sendFrom(TITLE_KEY, () => list.rename(title))

    const rewriteTo = (statement: string): Promise<boolean> =>
      forms.sendFrom(STATEMENT_KEY, () => list.rewrite(statement))

    const saveRename = async (renamed: Problem): Promise<void> => {
      const renaming = renameTo(renamed.title)
      flushResponse(http.expectOne('/api/problems/attic/title'), renamed)
      expect(await renaming).toBe(true)
      await answerLoad([renamed, LAMP, TEA])
    }

    beforeEach(async () => {
      sessionStorage.clear()
      forms = list.forms
      messages = TestBed.inject(MessageService)
      await answerLoad()
    })

    it('shows the new Title at once and keeps the renamed Problem shown', async () => {
      const renamed = {...ATTIC, title: 'Wet attic', version: 2}
      await saveRename(renamed)

      expect(listTitles(list.listedStreets())).toEqual([
        'Bright lamp',
        'Cold tea',
        'Wet attic'
      ])
      expect(list.shownStreet()?.problem).toEqual(renamed)
    })

    it('sends nothing when the text is the saved one', async () => {
      expect(await renameTo(ATTIC.title)).toBe(true)
      expect(await rewriteTo(ATTIC.statement)).toBe(true)

      expect(messages.message()).toBeNull()
    })

    it('takes a new Title back on Undo, from the version the rename led to', async () => {
      await saveRename({...ATTIC, title: 'Wet attic', version: 2})
      expect(messages.message()?.text).toBe('Title changed')

      const undoing = messages.undo()
      const request = http.expectOne('/api/problems/attic/title')
      expect(request.request.body).toEqual({title: ATTIC.title, version: 2})
      flushResponse(request, {...ATTIC, version: 3})
      await undoing

      expect(list.shownStreet()?.problem.title).toBe(ATTIC.title)
      expect(messages.message()?.text).toBe('Undone')
    })

    it('takes a rewritten statement back on Undo', async () => {
      const rewritten = {...ATTIC, statement: 'Boxes go mouldy', version: 2}
      const rewriting = rewriteTo(rewritten.statement)
      flushResponse(http.expectOne('/api/problems/attic'), rewritten)
      await rewriting
      expect(messages.message()?.text).toBe('Statement rewritten')

      const undoing = messages.undo()
      const request = http.expectOne('/api/problems/attic')
      expect(request.request.body).toEqual({
        statement: ATTIC.statement,
        version: 2
      })
      flushResponse(request, {...ATTIC, version: 3})
      await undoing

      expect(list.shownStreet()?.problem.statement).toBe(ATTIC.statement)
    })

    it('says at the top of the Problem that an Undo failed, and tries it again', async () => {
      await saveRename({...ATTIC, title: 'Wet attic', version: 2})
      const undoing = messages.undo()
      flushResponse(http.expectOne('/api/problems/attic/title'), null, 500)
      await undoing

      const refusal = forms.findRefusal(null)
      expect(refusal?.kind).toBe('failed')
      if (refusal?.kind === 'failed') refusal.retry?.()
      flushResponse(http.expectOne('/api/problems/attic/title'), {
        ...ATTIC,
        version: 3
      })
      await settle()

      expect(forms.refusal()).toBeNull()
      expect(messages.message()?.text).toBe('Undone')
    })

    it('says that an Undo came too late when another Problem took the old Title', async () => {
      await saveRename({...ATTIC, title: 'Wet attic', version: 2})
      const undoing = messages.undo()
      flushResponse(
        http.expectOne('/api/problems/attic/title'),
        {...PROBLEM_TITLE_TAKEN, problemId: 'newer'},
        409
      )
      await undoing

      expect(forms.findRefusal(null)).toMatchObject({
        kind: 'conflict',
        cause: 'Another Problem has this Title by now'
      })
    })

    it('withdraws the Undo once another Problem is shown', async () => {
      await saveRename({...ATTIC, title: 'Wet attic', version: 2})

      searchFor('lamp')

      expect(list.shownStreet()?.problem).toEqual(LAMP)
      expect(messages.message()).toBeNull()
    })

    it('keeps the Title the backend refused, with the Problem that has it', async () => {
      const renaming = renameTo('Squeaky door')
      flushResponse(
        http.expectOne('/api/problems/attic/title'),
        {...PROBLEM_TITLE_TAKEN, problemId: 'door'},
        409
      )
      const door = buildProblem({id: 'door', title: 'Squeaky door'})
      await settle()
      await answerLoad([ATTIC, LAMP, TEA, door])

      expect(await renaming).toBe(false)
      expect(listTitles(list.listedStreets())).toContain('Squeaky door')
      expect(forms.refusal()).toBeNull()
      expect(list.takenTitle()).toEqual({
        title: 'Squeaky door',
        holderId: 'door'
      })
    })

    it('says in the form what changed when a save is refused for its version', async () => {
      const rewriting = rewriteTo('Boxes go mouldy')
      flushResponse(
        http.expectOne('/api/problems/attic'),
        VERSION_CONFLICT,
        409
      )
      expect(await rewriting).toBe(false)
      expect(forms.findRefusal(STATEMENT_KEY)).toMatchObject({
        cause: 'This Problem changed while you had it open'
      })

      flushResponse(http.expectOne('/api/problems'), [
        {...ATTIC, title: 'Wet attic', version: 2}
      ])
      await settle()

      expect(forms.findRefusal(STATEMENT_KEY)).toMatchObject({
        cause: 'This Problem was renamed to “Wet attic” while you had it open'
      })
    })

    it('loads the new version and leaves the form with its text open', async () => {
      const changed = {...ATTIC, title: 'Wet attic', version: 2}
      forms.open(STATEMENT_KEY)
      const rewriting = rewriteTo('Boxes go mouldy')
      flushResponse(
        http.expectOne('/api/problems/attic'),
        VERSION_CONFLICT,
        409
      )
      await rewriting
      flushResponse(http.expectOne('/api/problems'), [changed])

      forms.requestNewVersion()
      await answerLoad([changed, LAMP, TEA])

      expect(list.shownStreet()?.problem).toEqual(changed)
      expect(forms.refusal()).toBeNull()
      expect(forms.isOpen(STATEMENT_KEY)).toBe(true)
      expect(messages.message()?.text).toBe('The Problem is up to date')
    })

    it('says in the form that a change was not saved when the save fails', async () => {
      const rewriting = rewriteTo('Boxes go mouldy')
      flushResponse(http.expectOne('/api/problems/attic'), null, 500)

      expect(await rewriting).toBe(false)
      expect(forms.findRefusal(STATEMENT_KEY)?.kind).toBe('failed')
    })

    it('keeps the form whose save the end of the session interrupted', async () => {
      const rewriting = rewriteTo('Boxes go mouldy')
      flushResponse(http.expectOne('/api/problems/attic'), null, 401)
      await rewriting

      expect(TestBed.inject(DraftService).readInterruptedForm()).toBe(
        STATEMENT_KEY
      )
    })

    it('does not count its own Title among those of the other Problems', () => {
      expect(list.otherProblems().map(({id}) => id)).toEqual(['lamp', 'tea'])
    })

    it('leads back from a Problem that was deleted meanwhile', async () => {
      open(ATTIC.id)
      const rewriting = rewriteTo('Boxes go mouldy')
      flushResponse(http.expectOne('/api/problems/attic'), null, 404)
      await settle()
      await answerLoad([LAMP, TEA])
      await rewriting

      expect(list.problemGone()).toBe(true)
      expect(messages.message()).toBeNull()
    })

    it('says that a Problem beside the list was deleted meanwhile', async () => {
      const rewriting = rewriteTo('Boxes go mouldy')
      flushResponse(http.expectOne('/api/problems/attic'), null, 404)
      await settle()
      await answerLoad([LAMP, TEA])
      await rewriting

      expect(list.shownStreet()?.problem).toEqual(LAMP)
      expect(messages.message()?.text).toBe('“Attic is damp” is gone')
    })

    it('does not call the Problem up to date when loading it again fails', async () => {
      forms.requestNewVersion()
      flushResponse(http.expectOne('/api/problems'), null, 500)
      http.expectOne('/api/ideas').flush([])
      http.expectOne(OPEN_PROPOSALS_URL).flush([])
      await settle()

      expect(messages.message()).toBeNull()
      expect(list.loadFailed()).toBe(true)
    })

    it('drops the failure of a save once another Problem is shown', async () => {
      const rewriting = rewriteTo('Boxes go mouldy')
      open(TEA.id)
      flushResponse(http.expectOne('/api/problems/attic'), null, 500)
      await rewriting

      expect(forms.refusal()).toBeNull()
    })

    it('opens the form again whose save the end of the session interrupted', async () => {
      TestBed.inject(DraftService).keepInterruptedForm('tea:title')
      const reloaded = TestBed.createComponent(ProblemListComponent)
      TestBed.tick()
      await answerLoad()

      const reloadedList = reloaded.componentInstance as unknown as ProblemList
      expect(reloadedList.shownStreet()?.problem).toEqual(TEA)
      expect(reloadedList.forms.isOpen('tea:title')).toBe(true)
      expect(TestBed.inject(DraftService).readInterruptedForm()).toBeNull()
    })

    it('offers no Undo once the page is left', async () => {
      const renaming = renameTo('Wet attic')
      fixture.destroy()
      flushResponse(http.expectOne('/api/problems/attic/title'), {
        ...ATTIC,
        title: 'Wet attic',
        version: 2
      })
      await renaming

      expect(messages.message()).toBeNull()
    })

    it('drops the answer to a save once another Problem is shown', async () => {
      const rewriting = rewriteTo('Boxes go mouldy')
      open(TEA.id)
      flushResponse(
        http.expectOne('/api/problems/attic'),
        VERSION_CONFLICT,
        409
      )

      expect(await rewriting).toBe(false)
      expect(forms.refusal()).toBeNull()
    })

    it('leaves the forms and the refusal of one Problem behind when another is shown', async () => {
      forms.open(STATEMENT_KEY)
      const rewriting = rewriteTo('Boxes go mouldy')
      flushResponse(http.expectOne('/api/problems/attic'), null, 500)
      await rewriting

      open(TEA.id)

      expect(forms.refusal()).toBeNull()
      expect(forms.isOpen(STATEMENT_KEY)).toBe(false)
    })
  })

  describe('linking an Idea to the shown Problem', () => {
    const LINK_KEY = 'attic:link'
    const FAN = buildIdea({id: 'fan', title: 'Attic fan', version: 4})
    const LINKED_FAN = {...FAN, problems: [LINKED_ATTIC], version: 5}
    let messages: MessageService

    const linkFan = async (): Promise<boolean> => {
      const linking = list.forms.sendFrom(LINK_KEY, () => list.linkIdea(FAN))
      flushResponse(
        http.expectOne({method: 'PUT', url: '/api/ideas/fan/problems/attic'}),
        LINKED_FAN
      )
      await settle()
      await answerLoad([TEA, ATTIC, LAMP], [KETTLE, LINKED_FAN])
      return linking
    }

    beforeEach(async () => {
      messages = TestBed.inject(MessageService)
      await answerLoad()
    })

    it('has the Idea on the street once it is linked', async () => {
      expect(await linkFan()).toBe(true)

      expect(list.shownStreet()?.ideas.map(({id}) => id)).toEqual(['fan'])
      expect(list.justLinkedId()).toBe('fan')
      expect(messages.message()?.text).toBe('“Attic fan” is linked')
    })

    it('keeps the Problem shown that has left the group with its first Idea', async () => {
      list.showGroup('no-ideas')
      TestBed.tick()

      await linkFan()

      expect(listTitles(list.listedStreets())).toEqual(['Bright lamp'])
      expect(list.shownStreet()?.problem).toEqual(ATTIC)
    })

    it('unlinks the Idea on Undo, from the version the Link led to', async () => {
      await linkFan()

      const undoing = messages.undo()
      const request = http.expectOne(
        ({method, url}) =>
          method === 'DELETE' && url === '/api/ideas/fan/problems/attic'
      )
      expect(request.request.params.get('version')).toBe('5')
      flushResponse(request, {...FAN, version: 6})
      await settle()
      await answerLoad([TEA, ATTIC, LAMP], [KETTLE, FAN])
      await undoing

      expect(list.shownStreet()?.ideas).toEqual([])
      expect(messages.message()?.text).toBe('Undone')
    })

    it('says so of an Idea that was deleted meanwhile, so that the Ideas are loaded again', async () => {
      const linking = list.forms.sendFrom(LINK_KEY, () => list.linkIdea(FAN))
      flushResponse(
        http.expectOne({method: 'PUT', url: '/api/ideas/fan/problems/attic'}),
        null,
        404
      )
      await settle()
      await answerLoad()

      expect(await linking).toBe(false)
      expect(list.forms.findRefusal(LINK_KEY)?.kind).toBe('conflict')
    })

    it('says in the form that the Idea changed meanwhile', async () => {
      const linking = list.forms.sendFrom(LINK_KEY, () => list.linkIdea(FAN))
      flushResponse(
        http.expectOne({method: 'PUT', url: '/api/ideas/fan/problems/attic'}),
        VERSION_CONFLICT,
        409
      )

      expect(await linking).toBe(false)
      expect(list.forms.findRefusal(LINK_KEY)).toMatchObject({
        kind: 'conflict',
        cause: '“Attic fan” was changed just now'
      })
    })
  })

  describe('deleting the shown Problem', () => {
    const button = document.createElement('button')
    let messages: MessageService

    const startDeleting = (): {
      deleting: Promise<void>
      dialog: DialogRef<'review', DeleteProblem>
    } => {
      const deleting = list.delete(button)
      const [dialog] = TestBed.inject(Dialog).openDialogs as DialogRef<
        'review',
        DeleteProblem
      >[]
      if (dialog === undefined) throw new Error('No dialog is open')
      return {deleting, dialog}
    }

    const answerDelete = (body: object | null, status: number): void => {
      flushResponse(
        http.expectOne({method: 'DELETE', url: '/api/problems/attic'}),
        body,
        status
      )
    }

    const readDialog = ({
      componentInstance
    }: DialogRef<'review', DeleteProblem>): DeleteProblem => {
      if (componentInstance === null) throw new Error('The dialog is closed')
      return componentInstance
    }

    beforeEach(async () => {
      messages = TestBed.inject(MessageService)
      await answerLoad()
    })

    it('names the linked Ideas in the dialog, merged originals last', async () => {
      open(LAMP.id)
      void list.loadStreets()
      const lampIdea = buildStreetIdea({id: 'shade', problems: [LINKED_LAMP]})
      await answerLoad([TEA, ATTIC, LAMP], [MERGED_DIMMER, lampIdea])

      const {dialog} = startDeleting()

      expect(
        readDialog(dialog)
          .linkedIdeas()
          .map(({id}) => id)
      ).toEqual(['shade', 'dimmer'])
      expect(readDialog(dialog).mergedCount()).toBe(1)
      dialog.close()
    })

    it('leads to all linked Ideas in the list of Ideas', async () => {
      const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true)
      const mug = buildStreetIdea({id: 'mug', problems: [LINKED_TEA]})
      open(TEA.id)
      void list.loadStreets()
      await answerLoad([TEA, ATTIC, LAMP], [KETTLE, mug])

      const {deleting, dialog} = startDeleting()
      dialog.close('review')
      await deleting

      const view = TestBed.inject(IdeaListViewService)
      expect(view.filter().problemId).toBe(TEA.id)
      expect(view.shownGroup()).toBe('all')
      expect(navigate).toHaveBeenCalledWith('/ideas')
    })

    it('leads to a single linked Idea itself, a merged original included', async () => {
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true)
      open(LAMP.id)

      const {deleting, dialog} = startDeleting()
      dialog.close('review')
      await deleting

      expect(navigate).toHaveBeenCalledWith(['/ideas', 'dimmer'], {
        queryParams: {problem: LAMP.id},
        fragment: 'problems'
      })
    })

    it('deletes nothing when the person keeps the Problem', async () => {
      const {deleting, dialog} = startDeleting()
      expect(readDialog(dialog).linkedIdeas()).toEqual([])
      dialog.close()
      await deleting

      http.expectNone({method: 'DELETE', url: '/api/problems/attic'})
      expect(listTitles(list.listedStreets())).toContain('Attic is damp')
    })

    it('takes the deleted Problem off the list, shows the next first one and says so', async () => {
      const navigate = vi.spyOn(router, 'navigateByUrl')

      const {deleting, dialog} = startDeleting()
      void readDialog(dialog).delete()
      answerDelete(null, 204)
      await deleting

      expect(list.shownStreet()?.problem).toEqual(LAMP)
      expect(navigate).not.toHaveBeenCalled()
      expect(messages.message()).toEqual({
        text: '“Attic is damp” is deleted',
        stays: true
      })
    })

    it('keeps the deleted Problem off the list when a load from before answers afterwards', async () => {
      void list.loadStreets()
      const olderProblems = http.expectOne('/api/problems')
      const olderIdeas = http.expectOne('/api/ideas')
      const olderProposals = http.expectOne(OPEN_PROPOSALS_URL)

      const {deleting, dialog} = startDeleting()
      void readDialog(dialog).delete()
      answerDelete(null, 204)
      await deleting
      flushResponse(olderProblems, [TEA, ATTIC, LAMP])
      flushResponse(olderIdeas, [KETTLE, MERGED_DIMMER])
      flushResponse(olderProposals, [])
      await settle()

      expect(listTitles(list.listedStreets())).not.toContain('Attic is damp')
    })

    it('leaves the address of a deleted Problem', async () => {
      const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true)
      open(ATTIC.id)

      const {deleting, dialog} = startDeleting()
      void readDialog(dialog).delete()
      answerDelete(null, 204)
      await deleting

      expect(navigate).toHaveBeenCalledWith('/problems')
    })

    it('stays on the page someone went to while the Problem was being deleted', async () => {
      const navigate = vi.spyOn(router, 'navigateByUrl')
      open(ATTIC.id)
      const {deleting, dialog} = startDeleting()
      const trying = readDialog(dialog).delete()
      dialog.close()
      await deleting
      fixture.destroy()
      answerDelete(null, 204)
      await trying

      expect(navigate).not.toHaveBeenCalled()
      expect(messages.message()?.text).toBe('“Attic is damp” is deleted')
    })

    it('stays open with the Idea that was linked meanwhile, and deletes nothing', async () => {
      const {dialog} = startDeleting()
      const trying = readDialog(dialog).delete()
      answerDelete(VERSION_CONFLICT, 409)
      await settle()
      const fan = buildStreetIdea({id: 'fan', problems: [LINKED_ATTIC]})
      await answerLoad([TEA, ATTIC, LAMP], [KETTLE, fan])
      await trying

      expect(readDialog(dialog).linkedMeanwhile()).toBe(true)
      expect(
        readDialog(dialog)
          .linkedIdeas()
          .map(({id}) => id)
      ).toEqual(['fan'])
      dialog.close()
    })

    it('says that the Idea linked meanwhile could not be loaded', async () => {
      const {dialog} = startDeleting()
      const trying = readDialog(dialog).delete()
      answerDelete(VERSION_CONFLICT, 409)
      await settle()
      flushResponse(http.expectOne('/api/problems'), null, 500)
      http.expectOne('/api/ideas').flush([])
      http.expectOne(OPEN_PROPOSALS_URL).flush([])
      await trying

      expect(readDialog(dialog).linkedNotLoaded()).toBe(true)

      const loading = readDialog(dialog).loadLinkedIdeas()
      const fan = buildStreetIdea({id: 'fan', problems: [LINKED_ATTIC]})
      await answerLoad([TEA, ATTIC, LAMP], [KETTLE, fan])
      await loading

      expect(readDialog(dialog).linkedNotLoaded()).toBe(false)
      expect(readDialog(dialog).linkedIdeas()).toHaveLength(1)
      dialog.close()
    })

    it('stays open when deleting fails, and sends one request at a time', async () => {
      const {dialog} = startDeleting()
      const trying = readDialog(dialog).delete()
      await readDialog(dialog).delete()
      answerDelete(null, 500)
      await trying

      expect(readDialog(dialog).lastOutcome()).toBe('failed')
      expect(readDialog(dialog).deleting()).toBe(false)
      expect(messages.message()).toBeNull()
      dialog.close()
    })

    it('says in a message that deleting failed once the dialog is closed', async () => {
      const {deleting, dialog} = startDeleting()
      const trying = readDialog(dialog).delete()
      dialog.close()
      await deleting
      answerDelete(null, 500)
      await trying

      expect(messages.message()?.text).toBe('“Attic is damp” was not deleted')
    })
  })
})
