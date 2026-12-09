import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import type {IdeaAndProblem} from '@alexandria/common/idea-and-problem-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {MoveStage} from '@alexandria/common/move-stage-schema'
import type {Actor} from '../../shared/models/actor.ts'

export interface Ideas {
  /** @throws UnknownProblemIdsError */
  capture(actor: Actor, input: CaptureIdea): Idea
  list(filter?: {problemId?: string}): Idea[]
  /** @throws IdeaNotFoundError */
  get(ideaId: string): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, ProblemNotFoundError */
  linkProblem(actor: Actor, change: IdeaAndProblem): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  unlinkProblem(actor: Actor, change: IdeaAndProblem): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, IdeaOutsideLifecycleError, StageRequirementsMissingError */
  moveStage(actor: Actor, move: MoveStage): Idea
}
