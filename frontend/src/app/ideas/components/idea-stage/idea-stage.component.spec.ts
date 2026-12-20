import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import type {IdeaStage} from '@alexandria/common/idea-stage-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {IdeaStageComponent} from './idea-stage.component'

const GRADUATION_LINK = 'https://example.com/kettle'

interface IdeaStagePanel {
  nextStage: Signal<LifecycleStage | undefined>
  earlierStages: Signal<LifecycleStage[]>
  graduateForm: FieldTree<{link: string}>
}

describe('IdeaStageComponent', () => {
  let fixture: ComponentFixture<IdeaStageComponent>
  let panel: IdeaStagePanel
  let graduationLinks: string[]
  let saveSucceeds: boolean

  beforeEach(() => {
    graduationLinks = []
    saveSucceeds = true
    fixture = TestBed.createComponent(IdeaStageComponent)
    fixture.componentRef.setInput('readOnly', false)
    fixture.componentRef.setInput('shelvedFrom', null)
    fixture.componentRef.setInput('missingRequirements', [])
    fixture.componentRef.setInput('graduationLink', null)
    fixture.componentRef.setInput('graduate', (link: string) => {
      graduationLinks.push(link)
      return Promise.resolve(saveSucceeds)
    })
    panel = fixture.componentInstance as unknown as IdeaStagePanel
  })

  function showStage(stage: IdeaStage | null): void {
    fixture.componentRef.setInput('stage', stage)
  }

  it.each<{
    stage: IdeaStage | null
    next: LifecycleStage | undefined
    earlier: LifecycleStage[]
  }>([
    {stage: 'spark', next: 'explored', earlier: []},
    {stage: 'shaped', next: 'ready', earlier: ['spark', 'explored']},
    {
      stage: 'ready',
      next: 'graduated',
      earlier: ['spark', 'explored', 'shaped']
    },
    {stage: 'graduated', next: undefined, earlier: []},
    {stage: 'shelved', next: undefined, earlier: []},
    {stage: null, next: undefined, earlier: []}
  ])(
    'offers the next and the earlier stages of an Idea whose stage is $stage',
    ({stage, next, earlier}) => {
      showStage(stage)

      expect(panel.nextStage()).toBe(next)
      expect(panel.earlierStages()).toEqual(earlier)
    }
  )

  it('offers no stage to move to when read-only', () => {
    showStage('shaped')
    fixture.componentRef.setInput('readOnly', true)

    expect(panel.nextStage()).toBeUndefined()
    expect(panel.earlierStages()).toEqual([])
  })

  it('graduates with the trimmed link and empties the form', async () => {
    showStage('ready')
    panel.graduateForm.link().value.set(` ${GRADUATION_LINK} `)

    await submit(panel.graduateForm)

    expect(graduationLinks).toEqual([GRADUATION_LINK])
    expect(panel.graduateForm.link().value()).toBe('')
  })

  it('keeps the link when the Idea did not graduate', async () => {
    saveSucceeds = false
    showStage('ready')
    panel.graduateForm.link().value.set(GRADUATION_LINK)

    await submit(panel.graduateForm)

    expect(panel.graduateForm.link().value()).toBe(GRADUATION_LINK)
  })
})
