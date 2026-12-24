import type {ProblemDetails} from '@alexandria/common/problem-details-schema'
import type {ProblemTitleTaken} from '@alexandria/common/problem-title-taken-schema'
import {PROBLEM_TITLE_TAKEN_TYPE} from '@alexandria/common/problem-title-taken-type'
import type {StageMoveRefused} from '@alexandria/common/stage-move-refused-schema'
import type {IdeaTitleTaken} from '@alexandria/common/idea-title-taken-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import type {FastifyInstance} from 'fastify'
import {ZodError} from 'zod'
import {
  AssumptionNotFoundError,
  IdeaGraduatedError,
  IdeaNotGraduatedError,
  IdeaLinkedToItselfError,
  IdeaMergedError,
  IdeaNotFoundError,
  IdeaNotMergeableError,
  IdeaOutsideLifecycleError,
  IdeaShelvedError,
  IdeaVersionConflictError,
  LinkAlreadyExistsError,
  LinkNotFoundError,
  QuestionNotFoundError,
  StageRequirementsMissingError,
  StageSkippedError,
  IdeaTitleTakenError,
  UnknownProblemIdsError
} from '../ideas/index.ts'
import {
  ProblemNotFoundError,
  ProblemStillLinkedError,
  ProblemTitleTakenError,
  ProblemVersionConflictError
} from '../problems/index.ts'
import {
  ProposalAlreadyDecidedError,
  ProposalNotFoundError,
  ProposalStaleError,
  ProposalWithoutTitleError
} from '../proposals/index.ts'
import {
  BuildingModelNotFoundError,
  BuildingSetNotAllowedError,
  BuildingSetRefusedError,
  BuildingSetsBusyError
} from '../village/index.ts'
import {
  InteractionNotFoundError,
  LoginStateInvalidError,
  NotLoggedInError,
  UpstreamLoginFailedError
} from '../auth/index.ts'

export function registerProblemDetails(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const problem = mapErrorToProblem(error)
    if (problem.status >= 500) request.log.error({err: error}, 'request failed')
    return reply
      .status(problem.status)
      .type('application/problem+json')
      .send(problem)
  })
}

function mapErrorToProblem(
  error: unknown
): ProblemDetails | StageMoveRefused | IdeaTitleTaken | ProblemTitleTaken {
  if (error instanceof IdeaTitleTakenError) {
    return {
      ...createProblem(409, 'Title taken', error.message),
      type: IDEA_TITLE_TAKEN_TYPE,
      ideaId: error.ideaId
    }
  }
  if (error instanceof ProblemTitleTakenError) {
    return {
      ...createProblem(409, 'Problem Title taken', error.message),
      type: PROBLEM_TITLE_TAKEN_TYPE,
      problemId: error.problemId
    }
  }
  if (error instanceof StageRequirementsMissingError) {
    return {
      ...createProblem(409, 'Stage requirements missing', error.message),
      missingRequirements: error.missingRequirements
    }
  }
  if (error instanceof NotLoggedInError) {
    return createProblem(401, 'Not logged in')
  }
  if (error instanceof LoginStateInvalidError) {
    return createProblem(400, 'Login failed', error.message)
  }
  if (error instanceof InteractionNotFoundError) {
    return createProblem(400, 'Authorization not found', error.message)
  }
  if (
    error instanceof IdeaVersionConflictError ||
    error instanceof ProblemVersionConflictError
  ) {
    return createProblem(409, 'Version conflict', error.message)
  }
  if (error instanceof IdeaOutsideLifecycleError) {
    return createProblem(409, 'Idea outside the Lifecycle', error.message)
  }
  if (error instanceof IdeaShelvedError) {
    return createProblem(409, 'Idea shelved', error.message)
  }
  if (error instanceof IdeaGraduatedError) {
    return createProblem(409, 'Idea graduated', error.message)
  }
  if (error instanceof IdeaNotGraduatedError) {
    return createProblem(409, 'Idea not graduated', error.message)
  }
  if (error instanceof IdeaMergedError) {
    return createProblem(409, 'Idea merged', error.message)
  }
  if (error instanceof IdeaNotMergeableError) {
    return createProblem(409, 'Idea not mergeable', error.message)
  }
  if (error instanceof StageSkippedError) {
    return createProblem(409, 'Stage skipped', error.message)
  }
  if (error instanceof IdeaNotFoundError) {
    return createProblem(404, 'Idea not found', error.message)
  }
  if (error instanceof QuestionNotFoundError) {
    return createProblem(404, 'Question not found', error.message)
  }
  if (error instanceof AssumptionNotFoundError) {
    return createProblem(404, 'Assumption not found', error.message)
  }
  if (error instanceof LinkNotFoundError) {
    return createProblem(404, 'Link not found', error.message)
  }
  if (error instanceof LinkAlreadyExistsError) {
    return createProblem(409, 'Link already exists', error.message)
  }
  if (error instanceof IdeaLinkedToItselfError) {
    return createProblem(400, 'Idea linked to itself', error.message)
  }
  if (error instanceof ProblemNotFoundError) {
    return createProblem(404, 'Problem not found', error.message)
  }
  if (error instanceof ProposalNotFoundError) {
    return createProblem(404, 'Proposal not found', error.message)
  }
  if (error instanceof ProposalAlreadyDecidedError) {
    return createProblem(409, 'Proposal already decided', error.message)
  }
  if (error instanceof ProposalStaleError) {
    return createProblem(409, 'Proposal stale', error.message)
  }
  if (error instanceof ProposalWithoutTitleError) {
    return createProblem(400, 'Proposal without a Title', error.message)
  }
  if (error instanceof BuildingSetNotAllowedError) {
    return createProblem(409, 'Building set not allowed', error.message)
  }
  if (error instanceof BuildingModelNotFoundError) {
    return createProblem(404, 'Building model not found', error.message)
  }
  if (error instanceof BuildingSetRefusedError) {
    return createProblem(400, 'Building set refused', error.message)
  }
  if (error instanceof BuildingSetsBusyError) {
    return createProblem(503, 'Building sets busy', error.message)
  }
  if (error instanceof UnknownProblemIdsError) {
    return createProblem(400, 'Unknown Problem', error.message)
  }
  if (error instanceof ProblemStillLinkedError) {
    return createProblem(409, 'Problem still linked', error.message)
  }
  if (error instanceof UpstreamLoginFailedError) {
    return createProblem(502, 'Login failed', error.message)
  }
  if (error instanceof ZodError) {
    return createProblem(400, 'Bad Request', error.message)
  }
  if (isClientError(error)) {
    return createProblem(error.statusCode, error.message)
  }
  return createProblem(500, 'Internal Server Error')
}

function createProblem(
  status: number,
  title: string,
  detail?: string
): ProblemDetails {
  return {
    type: 'about:blank',
    title,
    status,
    ...(detail === undefined ? {} : {detail})
  }
}

function isClientError(
  error: unknown
): error is {statusCode: number; message: string} {
  return (
    error instanceof Error &&
    'statusCode' in error &&
    typeof error.statusCode === 'number' &&
    error.statusCode >= 400 &&
    error.statusCode < 500
  )
}
