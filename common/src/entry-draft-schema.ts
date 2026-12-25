import * as z from 'zod'

/**
 * A Question or an Assumption in a form. An object rather than a string, so
 * each entry keeps its form field when another is inserted before it.
 */
export const entryDraftSchema = z.object({text: z.string()})

export type EntryDraft = z.infer<typeof entryDraftSchema>
