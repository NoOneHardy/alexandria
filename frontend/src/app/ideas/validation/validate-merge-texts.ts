import {type SchemaPath, validate} from '@angular/forms/signals'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {coreStatementSchema} from '@alexandria/common/core-statement-schema'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {titleSchema} from '@alexandria/common/title-schema'
import {validateText} from '../../shared/validation/validate-text'

/** What a new Spark is called and says. `findTitleRefusal` says why a Title is taken. */
export function validateMergeTexts(
  texts: {title: SchemaPath<string>; coreStatement: SchemaPath<string>},
  findTitleRefusal: (title: string) => string | null
): void {
  validateText(texts.title, titleSchema, {
    empty: 'Give the new Idea a Title.',
    tooLong: `Shorten it to ${String(TITLE_MAX_LENGTH)} characters.`
  })
  validate(texts.title, ({value}) => {
    const message = findTitleRefusal(value())
    return message === null ? undefined : {kind: 'taken', message}
  })
  validateText(texts.coreStatement, coreStatementSchema, {
    empty: 'Write a Core Statement, or use one of the texts.',
    tooLong: `Shorten it to ${String(CORE_STATEMENT_MAX_LENGTH)} characters.`
  })
}
