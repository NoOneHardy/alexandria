import {Pipe, type PipeTransform} from '@angular/core'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import {describeShelvedStage} from '@alexandria/common/describe-shelved-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {BuildingState} from '../models/building-state'
import type {IdeaBuilding} from '../models/idea-building'

type DrawnIdea = Pick<
  Idea,
  'id' | 'ideaType' | 'stage' | 'shelvedFrom' | 'scale' | 'mergedIntoTitle'
>

@Pipe({name: 'ideaBuilding'})
export class IdeaBuildingPipe implements PipeTransform {
  /** What `alx-building` needs to draw an Idea, with the label that says the same in words. */
  transform(idea: DrawnIdea): IdeaBuilding {
    const {state, stage} = findStateAndStage(idea)
    const ideaType = IDEA_TYPE_LABELS[idea.ideaType]
    return {
      form: chooseBuildingForm(idea),
      ideaType: idea.ideaType,
      state,
      label: stage === null ? ideaType : `${ideaType}, ${stage}`
    }
  }
}

// The state of a Shelved Building is named like the stage.
const {shelved} = ideaStageSchema.enum

function findStateAndStage(idea: DrawnIdea): {
  state: BuildingState
  stage: string | null
} {
  if (isMergedOriginal(idea)) return {state: 'merged', stage: 'Merged'}
  if (idea.stage === shelved) {
    return {state: shelved, stage: describeShelvedStage(idea.shelvedFrom)}
  }
  return {
    state: 'solid',
    stage: idea.stage === null ? null : STAGE_LABELS[idea.stage]
  }
}
