import * as z from 'zod'

// Loose because the upstream provider checks its own query parameters.
export const loginCallbackQuerySchema = z.looseObject({
  state: z.string()
})

export type LoginCallbackQuery = z.infer<typeof loginCallbackQuerySchema>
