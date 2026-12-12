import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaStage} from '@alexandria/common/idea-stage-schema'
import type {ideaTypeSchema} from '@alexandria/common/idea-type-schema'

export interface IdeaGroup {
  stage: IdeaStage | typeof ideaTypeSchema.enum.other
  label: string
  ideas: Idea[]
}
