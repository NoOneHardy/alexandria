import * as z from 'zod'

/**
 * What the browser's history keeps with the address of an open sheet, so that
 * it still holds after a reload. An address that was typed in has none of it.
 */
export const sheetHistorySchema = z.object({
  /** How many steps back the covered screen is. */
  stepsToScreen: z.number().nullable().catch(null),
  /** Whether the step before is the sheet that this was opened in. */
  openedInside: z.boolean().catch(false)
})

export type SheetHistory = z.infer<typeof sheetHistorySchema>
