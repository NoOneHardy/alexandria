import type {Signal, WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import {beforeEach, describe, expect, it} from 'vitest'
import {DraftService} from '../../services/draft.service'
import {MessageService} from '../../services/message.service'
import {FormsService} from '../../services/forms.service'
import {validateCoreStatement} from '../../validation/validate-core-statement'
import {DraftFormComponent} from './draft-form.component'

interface DraftForm {
  choice: WritableSignal<string>
  draftForm: Signal<FieldTree<{text: string}>>
  restored: Signal<boolean>
  cancel: () => void
}

const FORM_KEY = 'kettle:first-step'
const SAVED_FIRST_STEP = 'Buy a kettle'
const TYPED_FIRST_STEP = 'Borrow a kettle'

describe('DraftFormComponent', () => {
  let fixture: ComponentFixture<DraftFormComponent>
  let draftForm: DraftForm
  let drafts: DraftService
  let forms: FormsService
  let messages: MessageService
  let savedTexts: string[]
  let saved: boolean

  beforeEach(() => {
    sessionStorage.clear()
    TestBed.configureTestingModule({
      providers: [FormsService, provideRouter([])]
    })
    drafts = TestBed.inject(DraftService)
    forms = TestBed.inject(FormsService)
    messages = TestBed.inject(MessageService)
    savedTexts = []
    saved = true
  })

  function openForm(savedText = SAVED_FIRST_STEP, savedChoice = ''): void {
    forms.open(FORM_KEY)
    fixture = TestBed.createComponent(DraftFormComponent)
    draftForm = fixture.componentInstance as unknown as DraftForm
    fixture.componentRef.setInput('formKey', FORM_KEY)
    fixture.componentRef.setInput('label', 'First Step')
    fixture.componentRef.setInput('saveLabel', 'Save First Step')
    fixture.componentRef.setInput('limit', 300)
    fixture.componentRef.setInput('validateText', validateCoreStatement)
    fixture.componentRef.setInput('savedText', savedText)
    fixture.componentRef.setInput('savedChoice', savedChoice)
    fixture.componentRef.setInput('save', (text: string) => {
      savedTexts.push(text)
      return Promise.resolve(saved)
    })
    TestBed.tick()
  }

  function type(text: string): void {
    draftForm.draftForm().text().value.set(text)
    TestBed.tick()
  }

  function readText(): string {
    return draftForm.draftForm().text().value()
  }

  it('starts from the saved text when nothing was typed before', () => {
    openForm()

    expect(readText()).toBe(SAVED_FIRST_STEP)
    expect(draftForm.restored()).toBe(false)
    expect(drafts.read(FORM_KEY)).toBeNull()
  })

  it('starts from the draft that was typed earlier, and says so', () => {
    drafts.keep(FORM_KEY, TYPED_FIRST_STEP)

    openForm()

    expect(readText()).toBe(TYPED_FIRST_STEP)
    expect(draftForm.restored()).toBe(true)
  })

  it('does not call a draft equal to the saved text one that was written earlier', () => {
    drafts.keep(FORM_KEY, SAVED_FIRST_STEP)

    openForm()

    expect(draftForm.restored()).toBe(false)
  })

  it('does not call a draft of spaces one that was written earlier', () => {
    drafts.keep(FORM_KEY, '   ')

    openForm('')

    expect(draftForm.restored()).toBe(false)
  })

  it('keeps what is typed as a draft', () => {
    openForm()

    type(TYPED_FIRST_STEP)

    expect(drafts.read(FORM_KEY)).toBe(TYPED_FIRST_STEP)
  })

  it('keeps no draft of a text typed back to the saved one', () => {
    openForm()
    type(TYPED_FIRST_STEP)

    type(SAVED_FIRST_STEP)

    expect(drafts.read(FORM_KEY)).toBeNull()
  })

  it('gives the focus back to the same button once a discarded text is back', async () => {
    openForm()
    forms.open(FORM_KEY, 'menu-button')
    type(TYPED_FIRST_STEP)

    draftForm.cancel()
    await messages.undo()

    expect(forms.findOpenerId(FORM_KEY)).toBe('menu-button')
  })

  it('keeps the draft when it closes without Cancel, as on Escape', () => {
    openForm()
    type(TYPED_FIRST_STEP)

    forms.close(FORM_KEY)

    expect(forms.isOpen(FORM_KEY)).toBe(false)
    expect(drafts.read(FORM_KEY)).toBe(TYPED_FIRST_STEP)
    expect(messages.message()).toBeNull()
  })

  it('discards the draft on Cancel and offers to undo that', () => {
    openForm()
    type(TYPED_FIRST_STEP)

    draftForm.cancel()

    expect(forms.isOpen(FORM_KEY)).toBe(false)
    expect(drafts.read(FORM_KEY)).toBeNull()
    expect(messages.message()?.text).toBe('Text discarded')
    expect(messages.message()?.undo).toBeDefined()
  })

  it('opens the form with the discarded text again on Undo', async () => {
    openForm()
    type(TYPED_FIRST_STEP)
    draftForm.cancel()

    await messages.undo()

    expect(forms.isOpen(FORM_KEY)).toBe(true)
    expect(drafts.read(FORM_KEY)).toBe(TYPED_FIRST_STEP)
    expect(messages.message()?.text).toBe('Your text is back')
  })

  it('says nothing on Cancel when nothing was typed', () => {
    openForm()

    draftForm.cancel()

    expect(forms.isOpen(FORM_KEY)).toBe(false)
    expect(messages.message()).toBeNull()
  })

  it('says nothing on Cancel when only spaces were typed', () => {
    openForm('')
    type('   ')

    draftForm.cancel()

    expect(drafts.read(FORM_KEY)).toBeNull()
    expect(messages.message()).toBeNull()
  })

  it('saves the text trimmed, then closes and keeps no draft', async () => {
    openForm()
    type(`  ${TYPED_FIRST_STEP} `)

    await submit(draftForm.draftForm())

    expect(savedTexts).toEqual([TYPED_FIRST_STEP])
    expect(forms.isOpen(FORM_KEY)).toBe(false)
    expect(drafts.read(FORM_KEY)).toBeNull()
  })

  it('stays open with its draft when the text was not saved', async () => {
    saved = false
    openForm()
    type(TYPED_FIRST_STEP)

    await submit(draftForm.draftForm())

    expect(forms.isOpen(FORM_KEY)).toBe(true)
    expect(drafts.read(FORM_KEY)).toBe(TYPED_FIRST_STEP)
  })

  it('sends nothing that breaks the rule of its text', async () => {
    openForm()
    type('')

    await submit(draftForm.draftForm())

    expect(savedTexts).toEqual([])
    expect(forms.isOpen(FORM_KEY)).toBe(true)
  })

  it('tells where the change was started while it is sent', async () => {
    let sendingForm: string | null = null
    openForm()
    fixture.componentRef.setInput('save', () => {
      sendingForm = forms.readSendingForm()
      return Promise.resolve(true)
    })
    type(TYPED_FIRST_STEP)

    await submit(draftForm.draftForm())

    expect(sendingForm).toBe(FORM_KEY)
  })

  describe('what is chosen beside the text', () => {
    function choose(choice: string): void {
      draftForm.choice.set(choice)
      TestBed.tick()
    }

    it('starts from the saved choice', () => {
      openForm(SAVED_FIRST_STEP, 'untested')

      expect(draftForm.choice()).toBe('untested')
    })

    it('is kept with the text, and comes back with it', () => {
      openForm(SAVED_FIRST_STEP, 'untested')
      type(TYPED_FIRST_STEP)
      choose('refuted')
      forms.close(FORM_KEY)

      openForm(SAVED_FIRST_STEP, 'untested')

      expect(readText()).toBe(TYPED_FIRST_STEP)
      expect(draftForm.choice()).toBe('refuted')
    })

    it('is discarded on Cancel, so that the form opens with the saved choice again', () => {
      openForm(SAVED_FIRST_STEP, 'untested')
      choose('refuted')
      draftForm.cancel()

      openForm(SAVED_FIRST_STEP, 'untested')

      expect(draftForm.choice()).toBe('untested')
    })

    it('comes back with the discarded text on Undo', async () => {
      openForm(SAVED_FIRST_STEP, 'untested')
      type(TYPED_FIRST_STEP)
      choose('refuted')
      draftForm.cancel()
      await messages.undo()

      openForm(SAVED_FIRST_STEP, 'untested')

      expect(readText()).toBe(TYPED_FIRST_STEP)
      expect(draftForm.choice()).toBe('refuted')
    })

    it('is kept no longer once the text is saved', async () => {
      openForm(SAVED_FIRST_STEP, 'untested')
      type(TYPED_FIRST_STEP)
      choose('refuted')
      await submit(draftForm.draftForm())

      openForm(SAVED_FIRST_STEP, 'untested')

      expect(draftForm.choice()).toBe('untested')
    })
  })
})
