import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {ListProblemsQuery} from '@alexandria/common/list-problems-query-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {RenameProblemBody} from '@alexandria/common/rename-problem-body-schema'
import type {RewriteProblem} from '@alexandria/common/rewrite-problem-schema'
import type {DatedProblem} from './dated-problem.ts'

export interface Problems {
  /** @throws ProblemTitleTakenError */
  create(input: CreateProblem): Problem
  list(query: ListProblemsQuery): Problem[]
  /** Every Problem with when it was created: null for one created before times were recorded. */
  listDated(): DatedProblem[]
  /** @throws ProblemNotFoundError */
  get(problemId: string): Problem
  /** @throws ProblemNotFoundError naming every id that matches no Problem */
  getMany(problemIds: string[]): Problem[]
  /** @throws ProblemNotFoundError, ProblemVersionConflictError */
  rewrite(problemId: string, input: RewriteProblem): Problem
  /** @throws ProblemNotFoundError, ProblemVersionConflictError, ProblemTitleTakenError */
  rename(problemId: string, input: RenameProblemBody): Problem
  /** @throws ProblemNotFoundError, ProblemStillLinkedError */
  delete(problemId: string): void
}
