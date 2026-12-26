import type {RelatedMatch} from '../../shared/models/related-match'

/** An Idea to look at while someone writes a new one. */
export interface RelatedIdea extends RelatedMatch {
  capturedJustNow: boolean
}
