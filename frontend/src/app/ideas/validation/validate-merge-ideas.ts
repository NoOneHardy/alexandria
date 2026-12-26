import {
  type SchemaPath,
  type SchemaPathTree,
  validate
} from '@angular/forms/signals'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {coreStatementSchema} from '@alexandria/common/core-statement-schema'
import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'
import {MERGE_ORIGINALS_MIN_COUNT} from '@alexandria/common/merge-originals-min-count'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {titleSchema} from '@alexandria/common/title-schema'
import {requireIdeaType} from '../../shared/validation/require-idea-type'
import {validateText} from '../../shared/validation/validate-text'

/** What a Merge by hand needs. `findTitleRefusal` says why a Title is taken. */
export function validateMergeIdeas(
  draft: SchemaPathTree<MergeIdeasDraft>,
  findTitleRefusal: (title: string) => string | null
): void {
  requireSeveralIdeas(draft.ideas)
  validateText(draft.title, titleSchema, {
    empty: 'Give the new Idea a Title.',
    tooLong: `Shorten it to ${String(TITLE_MAX_LENGTH)} characters.`
  })
  validate(draft.title, ({value}) => {
    const message = findTitleRefusal(value())
    return message === null ? undefined : {kind: 'taken', message}
  })
  validateText(draft.coreStatement, coreStatementSchema, {
    empty: 'Write a Core Statement, or use one of the texts.',
    tooLong: `Shorten it to ${String(CORE_STATEMENT_MAX_LENGTH)} characters.`
  })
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
