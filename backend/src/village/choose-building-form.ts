import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import {findLifecycleStage} from './find-lifecycle-stage.ts'

const GROWN_FORMS: Record<
  Scale,
  Record<Exclude<LifecycleStage, 'spark' | 'explored'>, BuildingForm>
> = {
  small: {shaped: 'hut', ready: 'house', graduated: 'mansion'},
  large: {
    shaped: 'supermarket',
    ready: 'skyscraper',
    graduated: 'tower-complex'
  }
}

export function chooseBuildingForm(
  idea: Pick<Idea, 'id' | 'stage' | 'shelvedFrom' | 'scale'>
): BuildingForm {
  const {spark, explored} = lifecycleStageSchema.enum
  const stage = findLifecycleStage(idea)
  if (stage === null) return 'scenery'
  if (stage === spark) return 'brick'
  if (stage === explored) return 'construction-site'
  if (idea.scale === null) {
    throw new Error(`Idea ${idea.id} is ${stage} without a Scale`)
  }
  return GROWN_FORMS[idea.scale][stage]
}
