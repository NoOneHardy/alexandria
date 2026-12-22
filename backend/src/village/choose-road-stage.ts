import type {Idea} from '@alexandria/common/idea-schema'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import {
  type RoadStage,
  roadStageSchema
} from '@alexandria/common/road-stage-schema'

const IDEAS_PER_IMPROVEMENT = 5

const {explored, shaped, ready, graduated} = lifecycleStageSchema.enum
const IMPROVEMENTS_FROM_BEST: {
  stage: LifecycleStage
  roadStage: RoadStage
}[] = [
  {stage: graduated, roadStage: 'busy-road'},
  {stage: ready, roadStage: 'decorated-road'},
  {stage: shaped, roadStage: 'small-road'},
  {stage: explored, roadStage: 'gravel'}
]

export function chooseRoadStage(ideas: Pick<Idea, 'stage'>[]): RoadStage {
  const improvement = IMPROVEMENTS_FROM_BEST.find(
    ({stage}) => countIdeasFrom(stage, ideas) >= IDEAS_PER_IMPROVEMENT
  )
  return improvement?.roadStage ?? roadStageSchema.enum.dirt
}

function countIdeasFrom(
  firstStage: LifecycleStage,
  ideas: Pick<Idea, 'stage'>[]
): number {
  const stages = lifecycleStageSchema.options
  const countedStages = new Set<Idea['stage']>(
    stages.slice(stages.indexOf(firstStage))
  )
  return ideas.filter(({stage}) => countedStages.has(stage)).length
}
