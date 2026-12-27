import {type SchemaPath, validate} from '@angular/forms/signals'

interface TextSchema {
  safeParse(
    text: string
  ):
    | {success: true}
    | {success: false; error: {issues: readonly {code: string}[]}}
}

interface TextMessages {
  empty?: string
  tooLong: string
  /** One message, or how to choose it for the trimmed text. */
  malformed?: string | ((text: string) => string)
}

/**
 * Applies a `common/` schema to a text field, judging the text trimmed, as it
 * will be saved. Without an `empty` message, empty text is valid and the
 * schema judges only text that is given.
 */
export function validateText(
  path: SchemaPath<string>,
  schema: TextSchema,
  messages: TextMessages
): void {
  validate(path, ({value}) => {
    const text = value().trim()
    if (text === '') {
      return messages.empty === undefined
        ? undefined
        : {kind: 'empty', message: messages.empty}
    }
    const result = schema.safeParse(text)
    if (result.success) return undefined
    if (result.error.issues.some(({code}) => code === 'too_big')) {
      return {kind: 'tooLong', message: messages.tooLong}
    }
    const {malformed} = messages
    if (malformed === undefined) return {kind: 'malformed'}
    return {
      kind: 'malformed',
      message: typeof malformed === 'string' ? malformed : malformed(text)
    }
  })
}
