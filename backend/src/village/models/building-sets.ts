import type {AttachBuildingSet} from '@alexandria/common/attach-building-set-schema'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {AgentActor} from '../../shared/models/agent-actor.ts'

export interface BuildingSets {
  /** Replaces the set the Idea has. A refused or failed one leaves that set as it was. @throws IdeaNotFoundError, IdeaMergedError, IdeaVersionConflictError, BuildingSetNotAllowedError, BuildingSetRefusedError */
  attach(actor: AgentActor, set: AttachBuildingSet): Promise<Idea>
  /** Null for an Idea without one. An Idea retyped to Other keeps its set, unused. @throws IdeaNotFoundError */
  find(ideaId: string): CustomBuildingSet | null
}
