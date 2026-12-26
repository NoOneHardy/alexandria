import type {Idea} from '@alexandria/common/idea-schema'
import type {Inheritance} from '../models/inheritance'

export function listInheritance(originals: readonly Idea[]): Inheritance {
  const linkedProblems = originals.flatMap(({problems}) => problems)
  const problemsById = new Map(
    linkedProblems.map((problem) => [problem.id, problem])
  )
  return {
    problems: [...problemsById.values()].map((problem) => ({
      problem,
      ideaCount: linkedProblems.filter(({id}) => id === problem.id).length
    })),
    questions: originals.flatMap(({questions}) =>
      questions.filter(({answer}) => answer === null)
    ),
    assumptions: originals.flatMap(({assumptions}) => assumptions)
  }
}
