import type {AddAssumption} from '@alexandria/common/add-assumption-schema'
import type {AddLink} from '@alexandria/common/add-link-schema'
import type {AddQuestion} from '@alexandria/common/add-question-schema'
import type {AddNote} from '@alexandria/common/add-note-schema'
import type {AnswerQuestion} from '@alexandria/common/answer-question-schema'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import type {ClearFirstStep} from '@alexandria/common/clear-first-step-schema'
import type {DeleteIdea} from '@alexandria/common/delete-idea-schema'
import type {EditAssumption} from '@alexandria/common/edit-assumption-schema'
import type {EditQuestion} from '@alexandria/common/edit-question-schema'
import type {GraduateIdea} from '@alexandria/common/graduate-idea-schema'
import type {IdeaAndProblem} from '@alexandria/common/idea-and-problem-schema'
import type {IdeaAndQuestion} from '@alexandria/common/idea-and-question-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {ListIdeasQuery} from '@alexandria/common/list-ideas-query-schema'
import type {MoveStage} from '@alexandria/common/move-stage-schema'
import type {RemoveLink} from '@alexandria/common/remove-link-schema'
import type {RenameIdea} from '@alexandria/common/rename-idea-schema'
import type {RewriteCoreStatement} from '@alexandria/common/rewrite-core-statement-schema'
import type {ReviveIdea} from '@alexandria/common/revive-idea-schema'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import type {SetFirstStep} from '@alexandria/common/set-first-step-schema'
import type {SetIdeaType} from '@alexandria/common/set-idea-type-schema'
import type {SetScale} from '@alexandria/common/set-scale-schema'
import type {ShelveIdea} from '@alexandria/common/shelve-idea-schema'
import type {SetQuestionBlocking} from '@alexandria/common/set-question-blocking-schema'
import type {Actor} from '../../shared/models/actor.ts'
import type {ApprovedRewrite} from './approved-rewrite.ts'
import type {IdeaListeners} from './idea-listeners.ts'
import type {ProblemLink} from './problem-link.ts'
import type {RejectedRewrite} from './rejected-rewrite.ts'

export interface Ideas {
  /** @throws UnknownProblemIdsError, IdeaTitleTakenError */
  capture(actor: Actor, input: CaptureIdea): Idea
  list(query?: ListIdeasQuery): Idea[]
  /** Every link between an Idea and a Problem, with when it was made: null for a link made before times were recorded. */
  listProblemLinks(): ProblemLink[]
  /** @throws IdeaNotFoundError */
  get(ideaId: string): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, IdeaTitleTakenError */
  rename(actor: Actor, change: RenameIdea): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  rewriteCoreStatement(actor: Actor, change: RewriteCoreStatement): Idea
  /** Rewrites the Core Statement whatever the Idea's version: the caller makes sure the Proposal is still open. Records the approval even when the Core Statement already says it. @throws IdeaNotFoundError */
  applyApprovedRewrite(actor: Actor, rewrite: ApprovedRewrite): Idea
  /** @throws IdeaNotFoundError */
  recordRejectedRewrite(actor: Actor, rejection: RejectedRewrite): Idea
  /** Calls the listeners inside the transaction of the change, so one that throws undoes it. */
  subscribe(listeners: IdeaListeners): void
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, ProblemNotFoundError */
  linkProblem(actor: Actor, change: IdeaAndProblem): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  unlinkProblem(actor: Actor, change: IdeaAndProblem): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, IdeaOutsideLifecycleError, IdeaShelvedError, IdeaGraduatedError, StageSkippedError, StageRequirementsMissingError */
  moveStage(actor: Actor, move: MoveStage): Idea
  /** Moves a Ready Idea to Graduated, which is final. @throws IdeaNotFoundError, IdeaVersionConflictError, IdeaOutsideLifecycleError, IdeaShelvedError, IdeaGraduatedError, StageSkippedError, StageRequirementsMissingError */
  graduate(actor: Actor, change: GraduateIdea): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, IdeaOutsideLifecycleError, IdeaGraduatedError */
  shelve(actor: Actor, change: ShelveIdea): Idea
  /** Returns the Idea to the stage it was Shelved from, without checking that stage's requirements. @throws IdeaNotFoundError, IdeaVersionConflictError, IdeaOutsideLifecycleError */
  revive(actor: Actor, change: ReviveIdea): Idea
  /** Other enters the Lifecycle as a Spark; leaving it for Other drops the stage and the Shelved memory and keeps everything else. @throws IdeaNotFoundError, IdeaVersionConflictError, IdeaGraduatedError */
  setIdeaType(actor: Actor, change: SetIdeaType): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  setScale(actor: Actor, change: SetScale): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  setFirstStep(actor: Actor, change: SetFirstStep): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  clearFirstStep(actor: Actor, change: ClearFirstStep): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  addQuestion(actor: Actor, question: AddQuestion): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, QuestionNotFoundError */
  answerQuestion(actor: Actor, answer: AnswerQuestion): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, QuestionNotFoundError */
  reopenQuestion(actor: Actor, reopen: IdeaAndQuestion): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, QuestionNotFoundError */
  setQuestionBlocking(actor: Actor, change: SetQuestionBlocking): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, QuestionNotFoundError */
  editQuestion(actor: Actor, edit: EditQuestion): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  addNote(actor: Actor, note: AddNote): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError */
  addAssumption(actor: Actor, assumption: AddAssumption): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, AssumptionNotFoundError */
  editAssumption(actor: Actor, edit: EditAssumption): Idea
  /** @throws IdeaNotFoundError, IdeaVersionConflictError, AssumptionNotFoundError */
  setAssumptionState(actor: Actor, change: SetAssumptionState): Idea
  /** Records the Link on both Ideas and raises both versions. @throws IdeaNotFoundError, IdeaVersionConflictError, IdeaLinkedToItselfError, LinkAlreadyExistsError */
  addLink(actor: Actor, link: AddLink): Idea
  /** Takes either Idea of the Link, records the removal on both and raises both versions. @throws IdeaNotFoundError, IdeaVersionConflictError, LinkNotFoundError */
  removeLink(actor: Actor, removal: RemoveLink): Idea
  /** Takes the Idea's Contributions, Questions and Assumptions with it and unlinks its Problems, which stay. Its Links go too, recorded on each Idea at the other end. @throws IdeaNotFoundError, IdeaVersionConflictError */
  delete(actor: Actor, change: DeleteIdea): void
}
