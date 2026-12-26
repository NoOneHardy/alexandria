import type {ALL_GROUPS} from '../services/all-groups'
import type {NEEDS_YOU_GROUP} from '../services/needs-you-group'
import type {IdeaGroup} from './idea-group'

export type IdeaGroupChoice =
  IdeaGroup['key'] | typeof ALL_GROUPS | typeof NEEDS_YOU_GROUP
