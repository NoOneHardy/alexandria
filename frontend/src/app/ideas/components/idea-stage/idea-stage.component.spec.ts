import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaStage} from '@alexandria/common/idea-stage-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildIdea} from '../../../shared/testing/build-idea'
import {GraduationLinkDraftsService} from '../../services/graduation-link-drafts.service'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import type {GrowthStep} from '../../models/growth-step'
import {IdeaStageComponent} from './idea-stage.component'

const BLOCKING_QUESTION = {
  id: 'question-1',
  text: 'Who shares a kettle?',
  blocking: true,
  answer: null
}

interface IdeaStagePanel {
  nextStage: Signal<LifecycleStage | null>
  earlierStages: Signal<LifecycleStage[]>
  nextStep: Signal<GrowthStep | null>
  currentStep: Signal<GrowthStep>
  gates: Signal<{requirement: StageRequirement; met: boolean; label: string}[]>
}

describe('IdeaStageComponent', () => {
  let fixture: ComponentFixture<IdeaStageComponent>
  let panel: IdeaStagePanel

  beforeEach(() => {
    sessionStorage.clear()
    TestBed.configureTestingModule({providers: [ideaFormsProviders]})
    fixture = TestBed.createComponent(IdeaStageComponent)
    fixture.componentRef.setInput('readOnly', false)
    fixture.componentRef.setInput('grown', false)
    fixture.componentRef.setInput('leads', true)
    fixture.componentRef.setInput('openProposals', [])
    fixture.componentRef.setInput('graduate', () => Promise.resolve(true))
    panel = fixture.componentInstance as unknown as IdeaStagePanel
  })

  function showIdea(idea: Partial<Idea>): void {
    fixture.componentRef.setInput(
      'idea',
      buildIdea({id: 'kettle', scale: 'small', ...idea})
    )
  }

  it.each<{
    stage: IdeaStage | null
    next: LifecycleStage | null
    earlier: LifecycleStage[]
  }>([
    {stage: 'spark', next: 'explored', earlier: []},
    {stage: 'shaped', next: 'ready', earlier: ['explored', 'spark']},
    {
      stage: 'ready',
      next: 'graduated',
      earlier: ['shaped', 'explored', 'spark']
    },
    {stage: 'graduated', next: null, earlier: []},
    {stage: 'shelved', next: null, earlier: []},
    {stage: null, next: null, earlier: []}
  ])(
    'offers the next stage and the earlier ones, the nearest first, of an Idea whose stage is $stage',
    ({stage, next, earlier}) => {
      showIdea({stage, shelvedFrom: stage === 'shelved' ? 'spark' : null})

      expect(panel.nextStage()).toBe(next)
      expect(panel.earlierStages()).toEqual(earlier)
    }
  )

  it('offers no stage to move to when read-only', () => {
    showIdea({stage: 'shaped'})
    fixture.componentRef.setInput('readOnly', true)

    expect(panel.nextStage()).toBeNull()
    expect(panel.earlierStages()).toEqual([])
    expect(panel.nextStep()).toBeNull()
    expect(panel.gates()).toEqual([])
  })

  it.each<{idea: Partial<Idea>; nextForms: BuildingForm[]}>([
    {idea: {stage: 'spark', scale: null}, nextForms: ['construction-site']},
    {
      idea: {stage: 'explored', scale: null},
      nextForms: ['hut', 'supermarket']
    },
    {idea: {stage: 'explored', scale: 'large'}, nextForms: ['supermarket']},
    {idea: {stage: 'shaped', scale: 'small'}, nextForms: ['house']},
    {idea: {stage: 'ready', scale: 'large'}, nextForms: ['tower-complex']},
    {idea: {stage: 'graduated'}, nextForms: []},
    {idea: {stage: 'shelved', shelvedFrom: 'explored'}, nextForms: []},
    {idea: {stage: null, ideaType: 'other'}, nextForms: []}
  ])(
    'shows what an Idea with $idea becomes next: $nextForms',
    ({idea, nextForms}) => {
      showIdea(idea)

      expect(panel.nextStep()?.forms ?? []).toEqual(nextForms)
    }
  )

  it.each<{idea: Partial<Idea>; stageName: string}>([
    {idea: {stage: 'spark'}, stageName: 'Spark'},
    {idea: {stage: 'ready', scale: 'large'}, stageName: 'Ready'},
    {idea: {stage: 'shelved', shelvedFrom: 'shaped'}, stageName: 'Shelved'},
    {idea: {stage: null, ideaType: 'other'}, stageName: 'Other'}
  ])('names the stage of an Idea with $idea', ({idea, stageName}) => {
    showIdea(idea)

    expect(panel.currentStep().stage).toBe(stageName)
  })

  it('lists everything the next stage needs, met or missing', () => {
    showIdea({
      stage: 'explored',
      scale: null,
      missingRequirements: ['scale', 'answered-blocking-questions'],
      questions: [BLOCKING_QUESTION]
    })

    expect(panel.gates()).toEqual([
      {requirement: 'problem', met: true, label: 'A Problem is linked'},
      {requirement: 'scale', met: false, label: 'Choose the Scale'},
      {
        requirement: 'answered-blocking-questions',
        met: false,
        label: 'Answer the Blocking Question'
      }
    ])
  })

  it('needs only a Problem for Explored', () => {
    showIdea({stage: 'spark', missingRequirements: ['problem']})

    expect(panel.gates()).toEqual([
      {requirement: 'problem', met: false, label: 'Link a Problem'}
    ])
  })

  it('needs a First Step too for Ready, and says what is met', () => {
    showIdea({stage: 'shaped', missingRequirements: ['first-step']})

    expect(panel.gates()).toEqual([
      {requirement: 'problem', met: true, label: 'A Problem is linked'},
      {requirement: 'scale', met: true, label: 'The Scale is set'},
      {
        requirement: 'answered-blocking-questions',
        met: true,
        label: 'No Blocking Question is open'
      },
      {requirement: 'first-step', met: false, label: 'Write the First Step'}
    ])
  })

  it('counts the Blocking Questions without an answer when there are several', () => {
    showIdea({
      stage: 'explored',
      missingRequirements: ['answered-blocking-questions'],
      questions: [
        BLOCKING_QUESTION,
        {...BLOCKING_QUESTION, id: 'question-2'},
        {...BLOCKING_QUESTION, id: 'question-3', answer: 'Flatmates'},
        {...BLOCKING_QUESTION, id: 'question-4', blocking: false}
      ]
    })

    expect(panel.gates()[2]?.label).toBe('Answer 2 Blocking Questions')
  })

  it('lists nothing for a Ready Idea that only needs its link', () => {
    showIdea({stage: 'ready'})

    expect(panel.gates()).toEqual([])
  })

  it('lists what a Ready Idea lost before it can graduate', () => {
    showIdea({stage: 'ready', missingRequirements: ['problem']})

    expect(
      panel.gates().map(({requirement, met}) => ({requirement, met}))
    ).toEqual([
      {requirement: 'problem', met: false},
      {requirement: 'scale', met: true},
      {requirement: 'answered-blocking-questions', met: true},
      {requirement: 'first-step', met: true}
    ])
  })

  it.each<Partial<Idea>>([
    {stage: 'graduated'},
    {stage: 'shelved', shelvedFrom: 'explored'},
    {stage: null, ideaType: 'other'}
  ])('lists nothing for an Idea that cannot move: %o', (idea) => {
    showIdea(idea)

    expect(panel.gates()).toEqual([])
  })

  it('shows the site of the typed link as the address of the next Building, once nothing else is missing', () => {
    const drafts = TestBed.inject(GraduationLinkDraftsService)
    showIdea({stage: 'ready'})
    expect(panel.nextStep()?.address).toBeNull()

    drafts.keep('kettle', 'github.com/example')
    expect(panel.nextStep()?.address).toBe('github.com')

    showIdea({stage: 'ready', missingRequirements: ['problem']})
    expect(panel.nextStep()?.address).toBeUndefined()

    showIdea({stage: 'shaped'})
    expect(panel.nextStep()?.address).toBeUndefined()
  })
})
