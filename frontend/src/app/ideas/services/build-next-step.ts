import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import type {Idea} from '@alexandria/common/idea-schema'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import {scaleSchema} from '@alexandria/common/scale-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {GrowthStep} from '../models/growth-step'
import {findGraduationHost} from './find-graduation-host'

const {explored, graduated} = lifecycleStageSchema.enum

/**
 * The stage an Idea can grow to, with the outlines of its Building there. The
 * link typed for Graduating is its address, once nothing else is missing.
 */
export function buildNextStep(
  idea: Idea,
  nextStage: LifecycleStage,
  typedLink: string
): GrowthStep {
  // Until the Scale is chosen, a Construction Site can grow either way.
  const scales =
    idea.scale === null && nextStage !== explored
      ? scaleSchema.options
      : [idea.scale]
  return {
    stage: STAGE_LABELS[nextStage],
    forms: scales.map((scale) =>
      chooseBuildingForm({...idea, stage: nextStage, shelvedFrom: null, scale})
    ),
    state: 'dashed',
    ...(nextStage === graduated && idea.missingRequirements.length === 0
      ? {address: findGraduationHost(typedLink)}
      : {})
  }
}
