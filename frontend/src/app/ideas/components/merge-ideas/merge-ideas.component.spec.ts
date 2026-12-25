import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
  type TestRequest
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter, Router} from '@angular/router'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import type {MergeIdeasDraft} from '../../models/merge-ideas-draft'
import {buildIdea} from '../../../shared/testing/build-idea'
import {MergeIdeasComponent} from './merge-ideas.component'

const KETTLE = buildIdea({id: 'kettle'})
const TEAPOT = buildIdea({id: 'teapot'})
const MERGED = buildIdea({id: 'merged'})

interface MergeIdeas {
  form: FieldTree<MergeIdeasDraft>
  refusal: Signal<'conflict' | 'failed' | null>
}

describe('MergeIdeasComponent', () => {
  let fixture: ComponentFixture<MergeIdeasComponent>
  let merge: MergeIdeas
  let http: HttpTestingController
  let navigate: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true)
    http = TestBed.inject(HttpTestingController)
    fixture = TestBed.createComponent(MergeIdeasComponent)
    fixture.componentRef.setInput('originals', [KETTLE, TEAPOT])
    merge = fixture.componentInstance as unknown as MergeIdeas
    merge.form().value.set({
      title: ' Warm tea set ',
      coreStatement: ' Tea things that stay warm ',
      ideaType: 'business'
    })
  })

  function send(): {submitting: Promise<boolean>; request: TestRequest} {
    const submitting = submit(merge.form)
    return {submitting, request: http.expectOne('/api/merges')}
  }

  function refuse(request: TestRequest, type: string, status: number): void {
    request.flush(
      {type, title: 'Refused', status, ideaId: KETTLE.id},
      {status, statusText: 'Refused'}
    )
  }

  it('sends the trimmed texts and opens the new Idea', async () => {
    const {submitting, request} = send()

    expect(request.request.body).toMatchObject({
      title: 'Warm tea set',
      coreStatement: 'Tea things that stay warm',
      ideaType: 'business'
    })
    flushResponse(request, MERGED)
    await submitting
    expect(navigate).toHaveBeenCalledWith(['/ideas', MERGED.id])
  })

  it('stays where the person went when the answer comes after they left', async () => {
    const {submitting, request} = send()

    fixture.destroy()
    flushResponse(request, MERGED)

    await submitting
    expect(navigate).not.toHaveBeenCalled()
  })

  it('reloads nothing when a refusal comes after the person left', async () => {
    const {submitting, request} = send()

    fixture.destroy()
    refuse(request, 'about:blank', 404)

    await submitting
    expect(merge.refusal()).toBeNull()
    http.expectNone('/api/ideas')
  })

  it('shows a taken Title on the Title field', async () => {
    const {submitting, request} = send()

    refuse(request, IDEA_TITLE_TAKEN_TYPE, 409)

    await submitting
    expect(merge.form.title().errors()).toMatchObject([{kind: 'taken'}])
    expect(merge.refusal()).toBeNull()
  })

  it.each([
    {status: 409, refusal: 'conflict'},
    {status: 404, refusal: 'failed'}
  ])(
    'keeps the draft and reloads the Ideas after a $status refusal',
    async ({status, refusal}) => {
      const {submitting, request} = send()

      refuse(request, 'about:blank', status)

      await submitting
      expect(merge.refusal()).toBe(refusal)
      expect(merge.form.title().value()).toBe(' Warm tea set ')
      http.expectOne('/api/ideas')
    }
  )

  it('sends nothing with fewer than two Ideas selected', async () => {
    fixture.componentRef.setInput('originals', [KETTLE])

    expect(await submit(merge.form)).toBe(false)

    http.expectNone('/api/merges')
  })
})
