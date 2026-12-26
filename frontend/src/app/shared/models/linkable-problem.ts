import type {Problem} from '@alexandria/common/problem-schema'

/** What a form needs of a Problem to link an Idea to it. */
export type LinkableProblem = Omit<Problem, 'version'>
