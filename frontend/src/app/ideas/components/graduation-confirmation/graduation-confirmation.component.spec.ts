import {DIALOG_DATA, DialogRef} from '@angular/cdk/dialog'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {stubIntersectionObserver} from '../../../shared/testing/stub-intersection-observer'
import type {GraduationRequest} from '../../models/graduation-request'
import {listLooseEnds} from '../../services/list-loose-ends'
import {GraduationConfirmationComponent} from './graduation-confirmation.component'

interface Confirmation {
  looseEnds: string
  staleMerges: {id: string; titles: string; agentName: string}[]
  graduating: Signal<boolean>
  graduate: () => Promise<void>
  cancel: () => void
}

describe('GraduationConfirmationComponent', () => {
  let dialogRef: {close: ReturnType<typeof vi.fn>; disableClose: boolean}
  let graduate: ReturnType<typeof vi.fn<() => Promise<unknown>>>
  let endGraduating: () => void

  beforeEach(() => {
    vi.useFakeTimers()
    stubIntersectionObserver()
    dialogRef = {close: vi.fn(), disableClose: false}
    graduate = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          endGraduating = resolve
        })
    )
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function open(request: Partial<GraduationRequest> = {}): Confirmation {
    TestBed.configureTestingModule({
      providers: [
        {provide: DialogRef, useValue: dialogRef},
        {
          provide: DIALOG_DATA,
          useValue: {
            title: 'Kettle',
            link: 'https://example.com',
            looseEnds: [],
            staleMerges: [],
            graduate,
            ...request
          }
        }
      ]
    })
    return TestBed.createComponent(GraduationConfirmationComponent)
      .componentInstance as unknown as Confirmation
  }

  it('ignores presses in the first half second, so that a double press confirms nothing', () => {
    const confirmation = open()

    vi.advanceTimersByTime(499)
    void confirmation.graduate()
    expect(graduate).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    void confirmation.graduate()
    expect(graduate).toHaveBeenCalledOnce()
  })

  it('stays open while the Idea Graduates, takes no second press, and then closes', async () => {
    const confirmation = open()
    vi.advanceTimersByTime(500)
    const graduating = confirmation.graduate()

    void confirmation.graduate()
    confirmation.cancel()
    expect(confirmation.graduating()).toBe(true)
    expect(dialogRef.disableClose).toBe(true)
    expect(graduate).toHaveBeenCalledOnce()
    expect(dialogRef.close).not.toHaveBeenCalled()

    endGraduating()
    await graduating
    expect(dialogRef.close).toHaveBeenCalledOnce()
  })

  it('closes without Graduating on “Not yet”', () => {
    open().cancel()

    expect(dialogRef.close).toHaveBeenCalledOnce()
    expect(graduate).not.toHaveBeenCalled()
  })

  it('repeats the loose ends in one line and names every Merge that turns stale', () => {
    const question = {id: 'q', text: 'Who?', blocking: false, answer: null}
    const confirmation = open({
      looseEnds: listLooseEnds(
        buildIdea({
          id: 'kettle',
          questions: [question],
          assumptions: [
            {id: 'a', text: 'Tea', state: 'refuted', note: null},
            {id: 'b', text: 'Heat', state: 'untested', note: null}
          ]
        }),
        [buildProposal({id: 'rewrite', ideaId: 'kettle'})]
      ),
      staleMerges: [buildMergeProposal({id: 'merge'})]
    })

    expect(confirmation.looseEnds).toBe(
      'an open Proposal, 1 unanswered Question, 1 Refuted Assumption and 1 Untested Assumption'
    )
    expect(confirmation.staleMerges).toEqual([
      {
        id: 'merge',
        titles: 'Tea-minded kettle and Self-warming teapot',
        agentName: 'Claude'
      }
    ])
  })
})
