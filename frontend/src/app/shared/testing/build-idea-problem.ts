import type {Idea} from '@alexandria/common/idea-schema'

type IdeaProblem = Idea['problems'][number]

export function buildIdeaProblem(
  problem: Partial<IdeaProblem> & Pick<IdeaProblem, 'id'>
): IdeaProblem {
  return {
    title: `Problem ${problem.id}`,
    statement: `What Problem ${problem.id} is`,
    ...problem
  }
}
