import type {ALL_GROUPS} from '../services/all-groups'
import type {IdeaGroup} from './idea-group'

export type IdeaGroupChoice = IdeaGroup['key'] | typeof ALL_GROUPS
