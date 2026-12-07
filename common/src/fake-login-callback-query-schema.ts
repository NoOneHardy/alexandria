import * as z from 'zod'

export const fakeLoginCallbackQuerySchema = z.object({
  state: z.string(),
  id: z.string().regex(/^\d+$/),
  name: z.string()
})
