import * as z from 'zod'

/**
 * A Connect Request that can't be sent back to its Agent, as its page shows
 * it. Every text in it comes from the Agent.
 */
export const brokenConnectRequestSchema = z.object({
  /**
   * `unknown-agent`: the Agent's registration is gone. `wrong-return-address`:
   * the Agent asks for an address it didn't register. `no-longer-open`: the
   * request ran out or belongs to another browser.
   */
  kind: z.enum([
    'unknown-agent',
    'wrong-return-address',
    'no-longer-open',
    'other'
  ]),
  error: z.string(),
  description: z.string().nullable(),
  /** Whether the request names an Agent that is registered. */
  agentKnown: z.boolean(),
  /** Null for an Agent without a name, and for one that isn't known. */
  agentName: z.string().nullable(),
  /** The address the Agent asked for, without its query. */
  returnAddress: z.string().nullable(),
  /** When it happened, as an ISO 8601 timestamp. */
  time: z.string()
})

export type BrokenConnectRequest = z.infer<typeof brokenConnectRequestSchema>
