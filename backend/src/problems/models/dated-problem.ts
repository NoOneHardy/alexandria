import type {Problem} from '@alexandria/common/problem-schema'

export type DatedProblem = Pick<Problem, 'id' | 'title'> & {
  createdAt: Date | null
}
