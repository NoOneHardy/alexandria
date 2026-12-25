import * as z from 'zod'

/**
 * Where a Connect Request goes once its question is answered, as the connect
 * page is told instead of being sent there.
 */
export const connectResumeSchema = z.object({
  redirectTo: z.string(),
  /**
   * `asks`: the next question, on a page of Alexandria. `connected`: back to
   * the Agent, which gets access. `refused`: back to the Agent, which gets
   * none.
   */
  outcome: z.enum(['asks', 'connected', 'refused'])
})

export type ConnectResume = z.infer<typeof connectResumeSchema>
