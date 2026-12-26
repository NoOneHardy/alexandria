import {
  type SchemaPath,
  type SchemaPathTree,
  validate
} from '@angular/forms/signals'
import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'
import {MERGE_ORIGINALS_MIN_COUNT} from '@alexandria/common/merge-originals-min-count'
import {requireIdeaType} from '../../shared/validation/require-idea-type'
import {validateMergeTexts} from './validate-merge-texts'

/** What a Merge by hand needs. `findTitleRefusal` says why a Title is taken. */
export function validateMergeIdeas(
  draft: SchemaPathTree<MergeIdeasDraft>,
  findTitleRefusal: (title: string) => string | null
): void {
  requireSeveralIdeas(draft.ideas)
  validateMergeTexts(draft, findTitleRefusal)
  requireIdeaType(draft.ideaType)
}

function requireSeveralIdeas(path: SchemaPath<MergeIdeasDraft['ideas']>): void {
  validate(path, ({value}) => {
    const count = value().length
    if (count >= MERGE_ORIGINALS_MIN_COUNT) return undefined
    return {
      kind: 'too-few',
      message:
        count === 0
          ? 'Choose at least two Ideas.'
          : 'Choose at least one more Idea.'
    }
  })
}
