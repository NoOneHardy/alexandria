import * as z from 'zod'

export const fakeLoginPageQuerySchema = z.object({
  state: z.string()
})
