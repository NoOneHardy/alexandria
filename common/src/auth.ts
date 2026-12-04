import * as z from 'zod'

export const loginQuerySchema = z.object({
  returnTo: z.string().optional(),
})

export type LoginQuery = z.infer<typeof loginQuerySchema>

/**
 * The upstream login callback carries our `state` and whatever else the
 * upstream provider sends back, which the provider itself checks.
 */
export const loginCallbackQuerySchema = z.looseObject({
  state: z.string(),
})

export type LoginCallbackQuery = z.infer<typeof loginCallbackQuerySchema>

export const fakeLoginPageQuerySchema = z.object({
  state: z.string(),
})

/** What the fake upstream provider's login page sends to the callback. */
export const fakeLoginCallbackQuerySchema = z.object({
  state: z.string(),
  id: z.string().regex(/^\d+$/),
  name: z.string(),
})
