import {type SchemaPathTree, validate} from '@angular/forms/signals'
import {MERGE_ORIGINALS_MIN_COUNT} from '@alexandria/common/merge-originals-min-count'
import type {MergeIdeasDraft} from '../models/merge-ideas-draft'

export function requireOriginals(
  draft: SchemaPathTree<MergeIdeasDraft>,
  countOriginals: () => number
): void {
  validate(draft, () =>
    countOriginals() < MERGE_ORIGINALS_MIN_COUNT
      ? {kind: 'too-few', message: 'Select at least two Ideas to merge.'}
      : undefined
  )
}
