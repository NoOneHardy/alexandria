import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import type {IdeaGroup} from '../../shared/models/idea-group'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'

const {shelved} = ideaStageSchema.enum
const {other} = ideaTypeSchema.enum
const GROUP_LABELS: Record<IdeaGroup['key'], string> = {
  ...STAGE_LABELS,
  other: IDEA_TYPE_LABELS[other],
  'merged-originals': 'Merged'
}
const {graduated} = lifecycleStageSchema.enum
const GROUP_ORDER: IdeaGroup['key'][] = [
  ...lifecycleStageSchema.options.filter((stage) => stage !== graduated),
  other,
  graduated,
  shelved,
  'merged-originals'
]

function findGroupKey(
  idea: Pick<Idea, 'stage' | 'mergedIntoTitle'>
): IdeaGroup['key'] {
  return isMergedOriginal(idea) ? 'merged-originals' : (idea.stage ?? other)
}

@Pipe({name: 'groupIdeasByStage'})
export class GroupIdeasByStagePipe implements PipeTransform {
  transform(ideas: Idea[]): IdeaGroup[] {
    return GROUP_ORDER.map((key) => ({
      key,
      label: GROUP_LABELS[key],
      ideas: ideas.filter((idea) => findGroupKey(idea) === key)
    }))
  }
}
