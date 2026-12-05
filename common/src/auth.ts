import * as z from 'zod'

export const loginQuerySchema = z.object({
  returnTo: z.string().optional(),
})

export type LoginQuery = z.infer<typeof loginQuerySchema>

// Loose because the upstream provider checks its own query parameters.
export const loginCallbackQuerySchema = z.looseObject({
  state: z.string(),
})

export type LoginCallbackQuery = z.infer<typeof loginCallbackQuerySchema>

export const fakeLoginPageQuerySchema = z.object({
  state: z.string(),
})

export const fakeLoginCallbackQuerySchema = z.object({
  state: z.string(),
  id: z.string().regex(/^\d+$/),
  name: z.string(),
})
