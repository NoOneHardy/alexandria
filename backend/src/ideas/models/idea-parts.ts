import type {Idea} from '@alexandria/common/idea-schema'

export type IdeaParts = Pick<
  Idea,
  'problems' | 'questions' | 'assumptions' | 'links' | 'contributions'
>
