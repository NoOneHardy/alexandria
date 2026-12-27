import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {countDaysSinceEpoch} from '../../shared/services/count-days-since-epoch'
import type {BuildingStep} from '../models/building-step'
import type {VillageTimeline} from '../models/village-timeline'
import {listBuildingSteps} from './list-building-steps'
import {listScaleChoices} from './list-scale-choices'

const kinds = contributionKindSchema.enum

/** Null when there is no day before today to show. */
export function createVillageTimeline(
  {buildings}: Pick<VillagePlan, 'buildings'>,
  ideas: ReadonlyMap<string, Idea>,
  now: Date
): VillageTimeline | null {
  const today = countDaysSinceEpoch(now)
  // The clock of the backend may be ahead of this one.
  const findDay = (time: string): number =>
    Math.min(countDaysSinceEpoch(new Date(time)), today)
  const residents = buildings.flatMap(({ideaId}) => ideas.get(ideaId) ?? [])
  const changes = residents
    .flatMap((idea) =>
      listBuildingSteps(idea).flatMap((step) =>
        step.createdAt === null
          ? []
          : {
              time: step.createdAt,
              text: `${idea.title} ${describeStep(step, idea)}`
            }
      )
    )
    .sort((one, other) => Date.parse(one.time) - Date.parse(other.time))
    .map(({time, text}) => ({day: findDay(time), text}))
  const firstDay = changes[0]?.day ?? today
  if (firstDay === today) return null
  const scaleDays = residents
    .flatMap(listScaleChoices)
    .flatMap(({createdAt}) => (createdAt === null ? [] : findDay(createdAt)))
  const changedDays = [
    ...new Set([...changes.map(({day}) => day), ...scaleDays])
  ].sort((one, other) => one - other)
  return {firstDay, today, changedDays, changes}
}

function describeStep(
  {isArrival, stage}: BuildingStep,
  {contributions}: Idea
): string {
  if (isArrival || stage === null) {
    const isFromMerge = contributions.some(({kind}) => kind === kinds.merged)
    return isFromMerge ? 'came from a Merge' : 'was captured'
  }
  return stage === ideaStageSchema.enum.shelved
    ? 'was shelved'
    : `became ${STAGE_LABELS[stage]}`
}
