import type {AttachBuildingSet} from '@alexandria/common/attach-building-set-schema'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {RemoveBuildingSet} from '@alexandria/common/remove-building-set-schema'
import type {Actor} from '../../shared/models/actor.ts'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {BuildingModelHashes} from './building-model-hashes.ts'

export interface BuildingSets {
  /** Replaces the set the Idea has. A refused or failed one leaves that set as it was. @throws IdeaNotFoundError, IdeaMergedError, IdeaVersionConflictError, BuildingSetNotAllowedError, BuildingSetRefusedError */
  attach(actor: AgentActor, set: AttachBuildingSet): Promise<Idea>
  /** For good: the files go too. @throws IdeaNotFoundError, IdeaMergedError, IdeaVersionConflictError, BuildingSetNotFoundError */
  remove(actor: Actor, removal: RemoveBuildingSet): Idea
  /** Null for an Idea without one. An Idea retyped to Other keeps its set, unused. @throws IdeaNotFoundError */
  find(ideaId: string): CustomBuildingSet | null
  /** By the Idea's id. Leaves out a stored set that is not checked yet, or that holds a model the browser should never load. */
  listModelHashes(): ReadonlyMap<string, BuildingModelHashes>
  /** The GLB file. @throws BuildingModelNotFoundError */
  readModel(modelHash: string): Promise<Buffer>
  /** Ends the check of the stored sets, which runs in the background from the start. Call it before the database closes. */
  stopChecking(): void
}
