import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import type {IdeaGroup} from '../models/idea-group'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'

const {shelved} = ideaStageSchema.enum
const {other} = ideaTypeSchema.enum
const GROUP_LABELS: Record<IdeaGroup['key'], string> = {
  ...STAGE_LABELS,
  other: IDEA_TYPE_LABELS[other],
  'merged-originals': 'Merged'
}
const GROUP_ORDER: IdeaGroup['key'][] = [
  ...lifecycleStageSchema.options,
  other,
  shelved,
  'merged-originals'
]

function findGroupKey({
  stage,
  mergedIntoTitle
}: Pick<Idea, 'stage' | 'mergedIntoTitle'>): IdeaGroup['key'] {
  return mergedIntoTitle === null ? (stage ?? other) : 'merged-originals'
}

@Pipe({name: 'groupIdeasByStage'})
export class GroupIdeasByStagePipe implements PipeTransform {
  transform(ideas: Idea[]): IdeaGroup[] {
    return GROUP_ORDER.map((key) => ({
      key,
      label: GROUP_LABELS[key],
      ideas: ideas.filter((idea) => findGroupKey(idea) === key)
    })).filter(({ideas: grouped}) => grouped.length > 0)
  }
}
