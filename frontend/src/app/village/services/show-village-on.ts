import type {Building} from '@alexandria/common/building-schema'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import {chooseRoadStage} from '@alexandria/common/choose-road-stage'
import {findLifecycleStage} from '@alexandria/common/find-lifecycle-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {type Scale, scaleSchema} from '@alexandria/common/scale-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {countDaysSinceEpoch} from '../../shared/services/count-days-since-epoch'
import type {VillageDay} from '../models/village-day'
import {choosePathsToBrickyard} from './choose-paths-to-brickyard'
import {listBuildingSteps} from './list-building-steps'
import {listScaleChoices} from './list-scale-choices'

/**
 * The Village as it stood on a day in the past, on the Plots of today. What has
 * no date was there before the first day.
 */
export function showVillageOn(
  day: number,
  plan: VillagePlan,
  ideas: ReadonlyMap<string, Idea>
): VillageDay {
  const ideasThen = new Map<string, Idea>()
  const buildings = plan.buildings.flatMap((building) => {
    const idea = ideas.get(building.ideaId)
    const ideaThen = idea && showIdeaOn(day, idea)
    if (idea === undefined || ideaThen === undefined) return []
    ideasThen.set(idea.id, ideaThen)
    return showBuildingOf(ideaThen, idea, building)
  })
  return {
    plan: {
      ...plan,
      buildings,
      paths: choosePathsToBrickyard(buildings, plan.paths),
      roadStage: chooseRoadStage([...ideasThen.values()])
    },
    ideas: ideasThen
  }
}

function showIdeaOn(day: number, idea: Idea): Idea | undefined {
  const step = listBuildingSteps(idea).findLast((candidate) =>
    wasMadeBy(day, candidate)
  )
  return (
    step && {
      ...idea,
      stage: step.stage,
      shelvedFrom: step.shelvedFrom,
      scale: findScaleOn(day, idea)
    }
  )
}

function findScaleOn(day: number, idea: Idea): Scale {
  const {small} = scaleSchema.enum
  const choices = listScaleChoices(idea)
  if (choices.length === 0) return idea.scale ?? small
  const choice = choices.findLast((candidate) => wasMadeBy(day, candidate))
  return choice === undefined ? small : scaleSchema.parse(choice.body)
}

function wasMadeBy(
  day: number,
  {createdAt}: {createdAt: string | null}
): boolean {
  return createdAt === null || countDaysSinceEpoch(new Date(createdAt)) <= day
}

// Only the model of today's stage is known, so an earlier stage takes the
// default form.
function showBuildingOf(
  ideaThen: Idea,
  ideaToday: Idea,
  building: Building
): Building {
  const hasStageOfToday =
    findLifecycleStage(ideaThen) === findLifecycleStage(ideaToday)
  return {
    ...building,
    form: chooseBuildingForm(ideaThen),
    modelHash: hasStageOfToday ? building.modelHash : null,
    shelved: ideaThen.stage === ideaStageSchema.enum.shelved
  }
}
