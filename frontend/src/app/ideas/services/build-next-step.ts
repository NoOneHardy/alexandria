import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import type {Idea} from '@alexandria/common/idea-schema'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import {scaleSchema} from '@alexandria/common/scale-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {GrowthStep} from '../models/growth-step'

/** The stage an Idea can grow to, with the outlines of its Building there. */
export function buildNextStep(
  idea: Idea,
  nextStage: LifecycleStage
): GrowthStep {
  // Until the Scale is chosen, a Construction Site can grow either way.
  const scales =
    idea.scale === null && nextStage !== lifecycleStageSchema.enum.explored
      ? scaleSchema.options
      : [idea.scale]
  return {
    stage: STAGE_LABELS[nextStage],
    forms: scales.map((scale) =>
      chooseBuildingForm({...idea, stage: nextStage, shelvedFrom: null, scale})
    ),
    state: 'dashed'
  }
}
