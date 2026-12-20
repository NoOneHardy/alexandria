import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {ProblemWithLinkedIdeas} from '@alexandria/common/problem-with-linked-ideas-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import {ProblemDetailComponent} from './problem-detail.component'

const KETTLE_PROBLEM: ProblemWithLinkedIdeas = {
  id: 'problem-1',
  title: 'Cold tea',
  statement: 'Tea goes cold before anyone drinks it',
  version: 1,
  linkedIdeas: []
}

const LAMP_PROBLEM: ProblemWithLinkedIdeas = {
  id: 'problem-2',
  title: 'Bright lamp',
  statement: 'The lamp is too bright at bedtime',
  version: 1,
  linkedIdeas: []
}

interface ProblemDetail {
  problem: Signal<ProblemWithLinkedIdeas | null>
  loadFailed: Signal<boolean>
}

describe('ProblemDetailComponent', () => {
  let fixture: ComponentFixture<ProblemDetailComponent>
  let detail: ProblemDetail
  let http: HttpTestingController

  const showProblem = (problemId: string) => {
    fixture.componentRef.setInput('problemId', problemId)
    TestBed.tick()
    return http.expectOne(`/api/problems/${problemId}`)
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    fixture = TestBed.createComponent(ProblemDetailComponent)
    detail = fixture.componentInstance as unknown as ProblemDetail
    http = TestBed.inject(HttpTestingController)
  })

  it('keeps the newest Problem when an older load answers last', async () => {
    const olderLoad = showProblem(KETTLE_PROBLEM.id)
    flushResponse(showProblem(LAMP_PROBLEM.id), LAMP_PROBLEM)
    await settle()
    flushResponse(olderLoad, KETTLE_PROBLEM)
    await settle()

    expect(detail.problem()).toEqual(LAMP_PROBLEM)
  })

  it('keeps the newest Problem when an older load fails last', async () => {
    const olderLoad = showProblem(KETTLE_PROBLEM.id)
    flushResponse(showProblem(LAMP_PROBLEM.id), LAMP_PROBLEM)
    await settle()
    flushResponse(olderLoad, null, 500)
    await settle()

    expect(detail.loadFailed()).toBe(false)
  })

  it('reports a failed load', async () => {
    flushResponse(showProblem(KETTLE_PROBLEM.id), null, 500)
    await settle()

    expect(detail.loadFailed()).toBe(true)
  })
})
