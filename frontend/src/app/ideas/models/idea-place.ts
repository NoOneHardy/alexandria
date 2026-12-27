import type {IdeaRow} from '../../shared/models/idea-row'

/** A place on an Idea's page to lead to. The address names only rows. */
export type IdeaPlace = IdeaRow | 'proposal'
