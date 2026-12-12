import type {ListIdeasQuery} from '@alexandria/common/list-ideas-query-schema'

export type IdeaFilter = ListIdeasQuery & {problemId?: string}
