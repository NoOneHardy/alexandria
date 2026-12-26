import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {Problem} from '@alexandria/common/problem-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildProblem} from '../../../shared/testing/build-problem'
import {flushResponse} from '../../../shared/testing/flush-response'
import {stubIntersectionObserver} from '../../../shared/testing/stub-intersection-observer'
import {settle} from '../../../shared/testing/settle'
import {OtherProblemsService} from '../../services/other-problems.service'
import {SimilarProblemsComponent} from './similar-problems.component'

const PANTRY = buildProblem({
  id: 'pantry',
  title: 'Messy pantry',
  statement: 'Jars hide behind jars.'
})
const FRIDGE = buildProblem({
  id: 'fridge',
  title: 'Full fridge',
  statement: 'Leftovers spoil at the back.'
})

interface SimilarProblems {
  similarProblems: Signal<Problem[]>
  countText: Signal<string>
  state: Signal<string>
  empty: Signal<boolean>
}

describe('SimilarProblemsComponent', () => {
  let fixture: ComponentFixture<SimilarProblemsComponent>
  let similar: SimilarProblems

  beforeEach(() => {
    stubIntersectionObserver()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        OtherProblemsService
      ]
    })
    fixture = TestBed.createComponent(SimilarProblemsComponent)
    similar = fixture.componentInstance as unknown as SimilarProblems
    fixture.componentRef.setInput('problems', [PANTRY, FRIDGE])
    fixture.componentRef.setInput('scrollArea', document.createElement('div'))
    write('')
    void TestBed.inject(OtherProblemsService).load()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  async function answerProblems(status: number): Promise<void> {
    const http = TestBed.inject(HttpTestingController)
    flushResponse(http.expectOne('/api/problems'), [PANTRY, FRIDGE], status)
    flushResponse(http.expectOne('/api/ideas'), [])
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await settle()
  }

  function write(title: string, statement = ''): string[] {
    fixture.componentRef.setInput('written', {title, statement})
    return similar.similarProblems().map(({id}) => id)
  }

  it('counts the similar Problems for a screen reader', async () => {
    await answerProblems(200)

    write('Pantry')
    expect(similar.countText()).toBe('1 similar Problem')
    write('Pantry fridge')
    expect(similar.countText()).toBe('2 similar Problems')
    write('Violin')
    expect(similar.countText()).toBe('')
    expect(similar.empty()).toBe(true)
  })

  it('moves a clearly closer Problem to the top', async () => {
    await answerProblems(200)
    expect(write('Pantry')).toEqual(['pantry'])

    expect(write('Pantry', 'The full fridge hides leftovers')).toEqual([
      'fridge',
      'pantry'
    ])
  })

  it('leaves two Problems in their places while they are about as close', async () => {
    await answerProblems(200)
    expect(write('Fridge')).toEqual(['fridge'])

    expect(write('Fridge pantry')).toEqual(['fridge', 'pantry'])
    expect(write('Pantry fridge')).toEqual(['fridge', 'pantry'])
    expect(
      write('Full fridge, messy pantry', 'Leftovers and jars hide')
    ).toEqual(['fridge', 'pantry'])
  })

  it('says that similar ones are loading or not shown only once something is typed', async () => {
    expect(similar.empty()).toBe(true)
    write('P')
    expect(similar.state()).toBe('loading')
    expect(similar.empty()).toBe(false)

    await answerProblems(500)

    expect(similar.state()).toBe('not-loaded')
    write('')
    expect(similar.empty()).toBe(true)
  })
})
