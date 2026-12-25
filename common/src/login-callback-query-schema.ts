import * as z from 'zod'

// Loose because the upstream provider checks its own query parameters. A
// callback without a `state` fails like one whose `state` is unknown, so that
// it leads back to the login page too.
export const loginCallbackQuerySchema = z.looseObject({
  state: z.string().catch('')
})

export type LoginCallbackQuery = z.infer<typeof loginCallbackQuerySchema>
