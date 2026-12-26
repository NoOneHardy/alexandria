import type {Assumption} from '@alexandria/common/assumption-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Question} from '@alexandria/common/question-schema'

/** What a new Spark gets from the Ideas it is merged from. */
export interface Inheritance {
  /** Each Problem once, with how many of the Ideas have it. */
  problems: {problem: Idea['problems'][number]; ideaCount: number}[]
  questions: Question[]
  assumptions: Assumption[]
}
