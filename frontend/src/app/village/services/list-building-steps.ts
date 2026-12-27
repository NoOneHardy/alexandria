import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {findLifecycleStage} from '@alexandria/common/find-lifecycle-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import {
  type IdeaStage,
  ideaStageSchema
} from '@alexandria/common/idea-stage-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import type {BuildingStep} from '../models/building-step'

const kinds = contributionKindSchema.enum
const {spark, graduated, shelved} = ideaStageSchema.enum
const {other} = ideaTypeSchema.enum

/** How the Building of an Idea came to its form, the oldest step first. */
export function listBuildingSteps({
  ideaType,
  contributions
}: Pick<Idea, 'ideaType' | 'contributions'>): BuildingStep[] {
  // Every day shows the Idea Type of today, and Other has no stages.
  const isOutsideLifecycle = ideaType === other
  const steps: BuildingStep[] = []
  for (const contribution of contributions) {
    const {createdAt} = contribution
    const before = steps.at(-1)
    if (before === undefined) {
      if (!isArrival(contribution)) continue
      const stage = isOutsideLifecycle ? null : spark
      steps.push({isArrival: true, stage, shelvedFrom: null, createdAt})
      continue
    }
    const stage = isOutsideLifecycle ? null : readNewStage(contribution)
    if (stage === null || stage === before.stage) continue
    steps.push({
      isArrival: false,
      stage,
      shelvedFrom: stage === shelved ? findLifecycleStage(before) : null,
      createdAt
    })
  }
  return steps
}

function isArrival({kind}: Contribution): boolean {
  return kind === kinds.captured || kind === kinds.merged
}

function readNewStage({
  kind,
  body,
  previousBody
}: Contribution): IdeaStage | null {
  if (kind === kinds.graduated) return graduated
  // Back from Other, an Idea starts again as a Spark.
  if (kind === kinds['type-changed'] && previousBody === other) return spark
  return kind === kinds['stage-changed'] ? ideaStageSchema.parse(body) : null
}
