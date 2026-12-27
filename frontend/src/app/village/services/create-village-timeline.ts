import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {countDaysSinceEpoch} from '../../shared/services/count-days-since-epoch'
import type {BuildingStep} from '../models/building-step'
import type {VillageTimeline} from '../models/village-timeline'
import {listBuildingSteps} from './list-building-steps'

/** Null when there is no day before today to show. */
export function createVillageTimeline(
  {buildings}: Pick<VillagePlan, 'buildings'>,
  ideas: ReadonlyMap<string, Idea>,
  now: Date
): VillageTimeline | null {
  const today = countDaysSinceEpoch(now)
  const changes = buildings
    .flatMap(({ideaId}) => ideas.get(ideaId) ?? [])
    .flatMap((idea) =>
      listBuildingSteps(idea).flatMap((step) =>
        step.createdAt === null
          ? []
          : {
              time: new Date(step.createdAt),
              text: `${idea.title} ${describeStep(step, idea)}`
            }
      )
    )
    .sort((one, other) => one.time.getTime() - other.time.getTime())
    .map(({time, text}) => ({
      // The clock of the backend may be ahead of this one.
      day: Math.min(countDaysSinceEpoch(time), today),
      text
    }))
  const firstDay = changes[0]?.day ?? today
  return firstDay === today ? null : {firstDay, today, changes}
}

function describeStep(
  {isArrival, stage}: BuildingStep,
  {contributions}: Idea
): string {
  if (isArrival || stage === null) {
    const isFromMerge = contributions.some(
      ({kind}) => kind === contributionKindSchema.enum.merged
    )
    return isFromMerge ? 'came from a Merge' : 'was captured'
  }
  return stage === ideaStageSchema.enum.shelved
    ? 'was shelved'
    : `became ${STAGE_LABELS[stage]}`
}
