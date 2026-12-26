import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {ChosenProblem} from '@alexandria/common/chosen-problem-schema'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildProblem} from '../../shared/testing/build-problem'
import {flushResponse} from '../../shared/testing/flush-response'
import {CaptureDraftService} from './capture-draft.service'
import {ExistingProblemsService} from './existing-problems.service'
import {NewProblemService} from './new-problem.service'
import {NewProblemsAddingService} from './new-problems-adding.service'

const COLD_TEA: CreateProblem = {
  title: 'Cold tea',
  statement: 'Tea goes cold before anyone drinks it'
}
const LOUD_KITCHEN = buildProblem({id: 'kitchen', title: 'Loud kitchen'})

describe('NewProblemService', () => {
  let newProblem: NewProblemService
  let drafts: CaptureDraftService

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        CaptureDraftService,
        ExistingProblemsService,
        NewProblemService,
        NewProblemsAddingService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    newProblem = TestBed.inject(NewProblemService)
    drafts = TestBed.inject(CaptureDraftService)
    const loading = TestBed.inject(ExistingProblemsService).load()
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/problems'),
      [LOUD_KITCHEN]
    )
    await loading
  })

  function type({title, statement}: CreateProblem): void {
    newProblem.form.title().value.set(title)
    newProblem.form.statement().value.set(statement)
  }

  function keepNew(text: CreateProblem): ChosenProblem {
    newProblem.write(text.title)
    type(text)
    expect(newProblem.keep()).toBe(true)
    const kept = drafts.newProblems().at(-1)
    if (kept === undefined) throw new Error('No new Problem')
    return kept
  }

  it('starts with the Title searched for and is linked without the spaces around it', () => {
    newProblem.write('Cold tea')
    expect(newProblem.text()).toEqual({title: 'Cold tea', statement: ''})

    type({title: ' Cold tea ', statement: ` ${COLD_TEA.statement} `})
    expect(newProblem.keep()).toBe(true)

    expect(newProblem.opened()).toBe(false)
    expect(drafts.problems()).toEqual([
      expect.objectContaining({...COLD_TEA, status: 'new'})
    ])
  })

  it('shows the errors of a Problem that is not complete, and links nothing', () => {
    newProblem.write('Cold tea')

    expect(newProblem.keep()).toBe(false)

    expect(newProblem.opened()).toBe(true)
    expect(newProblem.form.statement().touched()).toBe(true)
    expect(drafts.problems()).toEqual([])
  })

  it('keeps its text when someone goes back, and its statement for another Title', () => {
    newProblem.write('Cold tea')
    type(COLD_TEA)
    newProblem.leave()
    expect(newProblem.opened()).toBe(false)
    expect(newProblem.unfinished()).toEqual(COLD_TEA)
    expect(newProblem.needsFinishing()).toBe(true)

    newProblem.continue()
    expect(newProblem.opened()).toBe(true)
    expect(newProblem.text()).toEqual(COLD_TEA)

    newProblem.leave()
    newProblem.write('Lukewarm tea')
    expect(newProblem.text()).toEqual({...COLD_TEA, title: 'Lukewarm tea'})
  })

  it('sets nothing aside when nothing was written', () => {
    newProblem.write('  ')
    newProblem.leave()

    expect(newProblem.opened()).toBe(false)
  })

  it('changes a new Problem in its place, and leaves it as it was on the way back', () => {
    const tea = keepNew(COLD_TEA)
    keepNew({title: 'Dark hall', statement: 'Nobody finds the switch'})

    newProblem.change(tea)
    type({...COLD_TEA, title: 'Lukewarm tea'})
    newProblem.leave()
    expect(newProblem.opened()).toBe(false)
    expect(drafts.problems().map(({title}) => title)).toEqual([
      'Cold tea',
      'Dark hall'
    ])

    newProblem.change(tea)
    type({...COLD_TEA, title: 'Lukewarm tea'})
    expect(newProblem.keep()).toBe(true)
    expect(drafts.problems().map(({title}) => title)).toEqual([
      'Lukewarm tea',
      'Dark hall'
    ])
  })

  it('keeps the unfinished Problem while another one is changed, and waits for it', () => {
    const tea = keepNew(COLD_TEA)
    newProblem.write('Dark hall')
    newProblem.leave()

    newProblem.change(tea)
    type({...COLD_TEA, title: 'Lukewarm tea'})
    expect(newProblem.finish()).toBe(false)

    expect(drafts.problems().map(({title}) => title)).toEqual(['Lukewarm tea'])
    expect(newProblem.unfinished()).toEqual({title: 'Dark hall', statement: ''})
    expect(newProblem.decisionMissing()).toBe(true)
  })

  it('puts an existing Problem in the place of the new one that is changed', () => {
    const tea = keepNew(COLD_TEA)
    keepNew({title: 'Dark hall', statement: 'Nobody finds the switch'})

    newProblem.change(tea)
    newProblem.linkInstead(LOUD_KITCHEN)

    expect(newProblem.opened()).toBe(false)
    expect(drafts.problems().map(({title}) => title)).toEqual([
      'Loud kitchen',
      'Dark hall'
    ])
  })

  it('refuses the Title of another Problem, which can be linked instead if it exists', () => {
    const tea = keepNew(COLD_TEA)

    newProblem.write('loud KITCHEN')
    newProblem.settleTitle()
    expect(newProblem.titleTaken()).toBe(true)
    expect(newProblem.titleHolder()).toEqual(LOUD_KITCHEN)

    newProblem.write('COLD TEA')
    newProblem.settleTitle()
    expect(newProblem.titleTaken()).toBe(true)
    expect(newProblem.titleHolder()).toBeNull()

    newProblem.change(tea)
    newProblem.settleTitle()
    expect(newProblem.titleTaken()).toBe(false)
  })
})
