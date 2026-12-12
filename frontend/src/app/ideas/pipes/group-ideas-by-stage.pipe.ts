import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import type {IdeaGroup} from '../models/idea-group'
import {IDEA_TYPE_LABELS} from '../models/idea-type-labels'
import {STAGE_LABELS} from '../models/stage-labels'

const {shelved} = ideaStageSchema.enum
const {other} = ideaTypeSchema.enum
const GROUP_ORDER: IdeaGroup['group'][] = [
  ...lifecycleStageSchema.options,
  other,
  shelved
]

@Pipe({name: 'groupIdeasByStage'})
export class GroupIdeasByStagePipe implements PipeTransform {
  transform(ideas: Idea[]): IdeaGroup[] {
    return GROUP_ORDER.map((group) => ({
      group,
      label: group === other ? IDEA_TYPE_LABELS[other] : STAGE_LABELS[group],
      ideas: ideas.filter(({stage}) => (stage ?? other) === group)
    })).filter(({ideas: grouped}) => grouped.length > 0)
  }
}
