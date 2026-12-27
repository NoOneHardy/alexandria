import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import type {SaveRefusal} from '../../shared/models/save-refusal'
import {ideaFormsProviders} from './idea-forms-providers'
import {IdeaFormsService} from './idea-forms.service'

const ANSWER_KEY = 'kettle:questions:q1:answer'
const TITLE_KEY = 'kettle:title'

function buildRefusal(formKey: string | null): SaveRefusal {
  return {kind: 'failed', formKey, retry: null}
}

describe('IdeaFormsService', () => {
  let forms: IdeaFormsService

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [ideaFormsProviders]})
    forms = TestBed.inject(IdeaFormsService)
  })

  it('shows a refusal beside the button for the next stage or the approval, or the link for Graduating, and not at the top as well', () => {
    forms.startOverFor('kettle')
    const places = [
      forms.buildNextStageKey(),
      forms.buildApprovalKey('proposal-1'),
      forms.buildGraduationKey()
    ]
    for (const place of places) {
      const refusal = buildRefusal(place)
      forms.showRefusal(refusal)

      expect(forms.isForm(place)).toBe(false)
      expect(forms.findRefusal(place)).toBe(refusal)
      expect(forms.findRefusal(null)).toBeNull()
    }
  })

  it('tells whoever saves how to send the change again, only while it is sent', () => {
    const retry = (): void => undefined

    const read = forms.sendFrom(null, () => forms.readSendingRetry(), retry)

    expect(read).toBe(retry)
    expect(forms.readSendingRetry()).toBeNull()
  })

  it('has no form open until one is asked for', () => {
    expect(forms.isOpen(ANSWER_KEY)).toBe(false)
    expect(forms.isOpen(TITLE_KEY)).toBe(false)
  })

  it('opens the form that is asked for, and no other', () => {
    forms.open(ANSWER_KEY)

    expect(forms.isOpen(ANSWER_KEY)).toBe(true)
    expect(forms.isOpen(TITLE_KEY)).toBe(false)
  })

  it('closes one form and leaves the others open', () => {
    forms.open(ANSWER_KEY)
    forms.open(TITLE_KEY)

    forms.close(ANSWER_KEY)

    expect(forms.isOpen(ANSWER_KEY)).toBe(false)
    expect(forms.isOpen(TITLE_KEY)).toBe(true)
  })

  it('closes every form and forgets the refusal for another Idea', () => {
    forms.open(ANSWER_KEY)
    forms.open(TITLE_KEY)
    forms.showRefusal(buildRefusal(null))

    forms.startOverFor('teapot')

    expect(forms.isOpen(ANSWER_KEY)).toBe(false)
    expect(forms.isOpen(TITLE_KEY)).toBe(false)
    expect(forms.refusal()).toBeNull()
  })

  it('names a form by its Idea, so that no two Ideas share a draft', () => {
    forms.startOverFor('kettle')
    const kettleKey = forms.buildRowKey('questions', 'q1', 'answer')
    forms.startOverFor('teapot')

    expect(kettleKey).toBe('kettle:questions:q1:answer')
    expect(forms.buildRowKey('questions', 'q1', 'answer')).toBe(
      'teapot:questions:q1:answer'
    )
  })

  it('knows the row a form stands in', () => {
    forms.startOverFor('kettle')

    expect(forms.findRow(forms.buildRowKey('questions', 'q1', 'answer'))).toBe(
      'questions'
    )
    expect(forms.findRow(forms.buildRowKey('first-step'))).toBe('first-step')
  })

  it('knows no row for a form outside the rows, or of another Idea', () => {
    forms.startOverFor('kettle')
    const kettleAnswerKey = forms.buildRowKey('questions', 'q1', 'answer')

    expect(forms.findRow(forms.buildKey('title'))).toBeNull()
    forms.startOverFor('teapot')
    expect(forms.findRow(kettleAnswerKey)).toBeNull()
  })

  it('owns the forms of the Idea shown only', () => {
    forms.startOverFor('kettle')
    const kettleTitleKey = forms.buildKey('title')

    expect(forms.ownsForm(kettleTitleKey)).toBe(true)
    forms.startOverFor('teapot')
    expect(forms.ownsForm(kettleTitleKey)).toBe(false)
  })

  it('knows the form a change is sent from only while it is sent', () => {
    const sendingForm = forms.sendFrom(ANSWER_KEY, () =>
      forms.readSendingForm()
    )

    expect(sendingForm).toBe(ANSWER_KEY)
    expect(forms.readSendingForm()).toBeNull()
  })

  it('forgets the sending form when sending throws', () => {
    expect(() =>
      forms.sendFrom(ANSWER_KEY, () => {
        throw new Error('not sent')
      })
    ).toThrow('not sent')

    expect(forms.readSendingForm()).toBeNull()
  })

  describe('where refusal is shown', () => {
    it('is the form the change was started in, while that is open', () => {
      const refusal = buildRefusal(ANSWER_KEY)
      forms.open(ANSWER_KEY)
      forms.open(TITLE_KEY)

      forms.showRefusal(refusal)

      expect(forms.findRefusal(ANSWER_KEY)).toBe(refusal)
      expect(forms.findRefusal(TITLE_KEY)).toBeNull()
      expect(forms.findRefusal(null)).toBeNull()
    })

    it('is the top of the page for a change without a form', () => {
      const refusal = buildRefusal(null)
      forms.open(ANSWER_KEY)

      forms.showRefusal(refusal)

      expect(forms.findRefusal(null)).toBe(refusal)
      expect(forms.findRefusal(ANSWER_KEY)).toBeNull()
    })

    it('is the top of the page once the form has closed', () => {
      const refusal = buildRefusal(ANSWER_KEY)
      forms.open(ANSWER_KEY)
      forms.showRefusal(refusal)

      forms.close(ANSWER_KEY)

      expect(forms.findRefusal(null)).toBe(refusal)
    })

    it('is nowhere once the refusal is cleared', () => {
      forms.showRefusal(buildRefusal(null))

      forms.clearRefusal()

      expect(forms.findRefusal(null)).toBeNull()
    })
  })

  it('tells whoever listens that the new version is asked for', () => {
    let requests = 0
    forms.newVersionRequested.subscribe(() => requests++)

    forms.requestNewVersion()

    expect(requests).toBe(1)
  })
})
