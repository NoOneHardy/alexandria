import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import {ProblemListComponent} from './problem-list.component'

const KETTLE_PROBLEM = {
  id: 'problem-1',
  title: 'Cold tea',
  statement: 'Tea goes cold before anyone drinks it',
  version: 1
}

const LAMP_PROBLEM = {
  id: 'problem-2',
  title: 'Cold lamp',
  statement: 'The lamp is too bright at bedtime',
  version: 1
}

interface ProblemList {
  problems: Signal<Problem[]>
  search: FieldTree<string>
  createForm: FieldTree<{title: string; statement: string}>
}

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve))
}

describe('ProblemListComponent', () => {
  let list: ProblemList
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    const fixture = TestBed.createComponent(ProblemListComponent)
    list = fixture.componentInstance as unknown as ProblemList
    http = TestBed.inject(HttpTestingController)
    TestBed.tick()
  })

  it('keeps an added Problem when the first load answers after the reload', async () => {
    const firstLoad = http.expectOne('/api/problems')
    list.createForm.title().value.set(KETTLE_PROBLEM.title)
    list.createForm.statement().value.set(KETTLE_PROBLEM.statement)
    const submitting = submit(list.createForm)
    flushResponse(
      http.expectOne({method: 'POST', url: '/api/problems'}),
      KETTLE_PROBLEM,
      201
    )
    await settle()
    flushResponse(http.expectOne('/api/problems'), [KETTLE_PROBLEM])
    await submitting
    flushResponse(firstLoad, [])
    await settle()

    expect(list.problems()).toEqual([KETTLE_PROBLEM])
  })

  it('shows the newest search when an older one answers last', async () => {
    flushResponse(http.expectOne('/api/problems'), [
      KETTLE_PROBLEM,
      LAMP_PROBLEM
    ])
    await settle()
    list.search().value.set('cold')
    TestBed.tick()
    const olderSearch = http.expectOne('/api/problems?search=cold')
    list.search().value.set('cold tea')
    TestBed.tick()
    flushResponse(http.expectOne('/api/problems?search=cold%20tea'), [
      KETTLE_PROBLEM
    ])
    await settle()
    flushResponse(olderSearch, [KETTLE_PROBLEM, LAMP_PROBLEM])
    await settle()

    expect(list.problems()).toEqual([KETTLE_PROBLEM])
  })
})
