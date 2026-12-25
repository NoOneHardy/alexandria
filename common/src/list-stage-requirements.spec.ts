import {describe, expect, it} from 'vitest'
import type {LifecycleStage} from './lifecycle-stage-schema.ts'
import {listStageRequirements} from './list-stage-requirements.ts'
import type {StageRequirement} from './stage-requirement-schema.ts'

describe('listStageRequirements', () => {
  it.each<{stage: LifecycleStage; requirements: StageRequirement[]}>([
    {stage: 'spark', requirements: []},
    {stage: 'explored', requirements: ['problem']},
    {
      stage: 'shaped',
      requirements: ['problem', 'scale', 'answered-blocking-questions']
    },
    {
      stage: 'ready',
      requirements: [
        'problem',
        'scale',
        'answered-blocking-questions',
        'first-step'
      ]
    },
    {
      stage: 'graduated',
      requirements: [
        'problem',
        'scale',
        'answered-blocking-questions',
        'first-step'
      ]
    }
  ])(
    'lists what $stage needs, with everything the stages before it need',
    ({stage, requirements}) => {
      expect(listStageRequirements(stage)).toEqual(requirements)
    }
  )
})
