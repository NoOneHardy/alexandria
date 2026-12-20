import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {beforeEach, describe, expect, it} from 'vitest'
import {IdeaFirstStepComponent} from './idea-first-step.component'

const SAVED_FIRST_STEP = 'Ask five tea drinkers'
const FIRST_STEP_DRAFT = 'Sketch the kettle'

interface IdeaFirstStep {
  firstStepForm: FieldTree<{firstStep: string}>
}

describe('IdeaFirstStepComponent', () => {
  let fixture: ComponentFixture<IdeaFirstStepComponent>
  let panel: IdeaFirstStep
  let savedFirstSteps: string[]
  let saveSucceeds: boolean

  beforeEach(() => {
    savedFirstSteps = []
    saveSucceeds = true
    fixture = TestBed.createComponent(IdeaFirstStepComponent)
    fixture.componentRef.setInput('readOnly', false)
    fixture.componentRef.setInput('saveFirstStep', (firstStep: string) => {
      savedFirstSteps.push(firstStep)
      return Promise.resolve(saveSucceeds)
    })
    panel = fixture.componentInstance as unknown as IdeaFirstStep
    showFirstStep(SAVED_FIRST_STEP)
  })

  function showFirstStep(firstStep: string | null): void {
    fixture.componentRef.setInput('firstStep', firstStep)
    TestBed.tick()
  }

  it('fills the field with the saved First Step and empties it once cleared', () => {
    expect(panel.firstStepForm.firstStep().value()).toBe(SAVED_FIRST_STEP)

    showFirstStep(null)

    expect(panel.firstStepForm.firstStep().value()).toBe('')
  })

  it('saves the trimmed First Step', async () => {
    panel.firstStepForm.firstStep().value.set(` ${FIRST_STEP_DRAFT} `)

    await submit(panel.firstStepForm)

    expect(savedFirstSteps).toEqual([FIRST_STEP_DRAFT])
  })

  it('keeps the draft when it was not saved', async () => {
    saveSucceeds = false
    panel.firstStepForm.firstStep().value.set(FIRST_STEP_DRAFT)

    await submit(panel.firstStepForm)

    expect(panel.firstStepForm.firstStep().value()).toBe(FIRST_STEP_DRAFT)
  })
})
