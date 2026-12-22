import type {Idea} from '@alexandria/common/idea-schema'
import type {ListIdeasOutput} from '@alexandria/common/list-ideas-output-schema'

export function buildListedIdea(idea: Idea): ListIdeasOutput['ideas'][number] {
  return {
    id: idea.id,
    title: idea.title,
    coreStatement: idea.coreStatement,
    ideaType: idea.ideaType,
    stage: idea.stage,
    scale: idea.scale,
    firstStep: idea.firstStep,
    mergedIntoTitle: idea.mergedIntoTitle,
    version: idea.version
  }
}
