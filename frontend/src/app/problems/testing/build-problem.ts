import type {Problem} from '@alexandria/common/problem-schema'

export function buildProblem(
  problem: Partial<Problem> & Pick<Problem, 'id'>
): Problem {
  return {
    title: `Problem ${problem.id}`,
    statement: `What Problem ${problem.id} is`,
    version: 1,
    ...problem
  }
}
