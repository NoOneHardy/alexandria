import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildProblem} from '../../../shared/testing/build-problem'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import {OtherProblemsService} from '../../services/other-problems.service'
import {SimilarProblemComponent} from './similar-problem.component'

const TEA = buildProblem({id: 'tea', title: 'Cold tea'})

describe('SimilarProblemComponent', () => {
  let fixture: ComponentFixture<SimilarProblemComponent>
  let opened: {heading: Signal<string>}

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        OtherProblemsService
      ]
    })
    fixture = TestBed.createComponent(SimilarProblemComponent)
    opened = fixture.componentInstance as unknown as {heading: Signal<string>}
    fixture.componentRef.setInput('problemId', TEA.id)
    TestBed.tick()
  })

  async function answerLoad(problems: Problem[], status = 200): Promise<void> {
    const http = TestBed.inject(HttpTestingController)
    flushResponse(http.expectOne('/api/problems'), problems, status)
    flushResponse(http.expectOne('/api/ideas'), [])
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await settle()
    TestBed.tick()
  }

  it('loads the Problems again for one the form doesn’t know yet', async () => {
    expect(opened.heading()).toBe('Loading the Problem')

    await answerLoad([TEA])

    expect(opened.heading()).toBe('Cold tea')
  })

  it('says that the Problem is gone, and asks no second time', async () => {
    await answerLoad([])

    expect(opened.heading()).toBe('This Problem is gone')
    TestBed.inject(HttpTestingController).verify()
  })

  it('says that the Problem can’t be loaded', async () => {
    await answerLoad([], 500)

    expect(opened.heading()).toBe('This Problem can’t be loaded right now')
  })
})
