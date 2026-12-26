import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {expect, it} from 'vitest'
import {buildIdea} from '../../../shared/testing/build-idea'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {OtherIdeasService} from '../../../shared/services/other-ideas.service'
import {RelatedIdeaComponent} from './related-idea.component'

it('shows the Idea of its address, also when an older answer comes last', async () => {
  const kettle = buildIdea({id: 'kettle'})
  const teapot = buildIdea({id: 'teapot'})
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      CaptureDraftService,
      OtherIdeasService
    ]
  })
  const http = TestBed.inject(HttpTestingController)
  const fixture = TestBed.createComponent(RelatedIdeaComponent)
  const opened = fixture.componentInstance as unknown as {
    idea: Signal<Idea | null>
  }
  fixture.componentRef.setInput('ideaId', kettle.id)
  TestBed.tick()
  const olderRead = http.expectOne('/api/ideas/kettle')
  fixture.componentRef.setInput('ideaId', teapot.id)
  TestBed.tick()

  flushResponse(http.expectOne('/api/ideas/teapot'), teapot)
  await settle()
  flushResponse(olderRead, kettle)
  await settle()

  expect(opened.idea()).toEqual(teapot)
})
