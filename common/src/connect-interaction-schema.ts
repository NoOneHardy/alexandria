import * as z from 'zod'
import {connectReturnAddressSchema} from './connect-return-address-schema.ts'
import {consentChoiceSchema} from './consent-choice-schema.ts'

/** What the connect page at `/connect/<uid>` has to do next. */
export const connectInteractionSchema = z.discriminatedUnion('prompt', [
  z.object({
    prompt: z.literal('login'),
    /** The name the Agent registered with, or null when it gave none. */
    agentName: z.string().nullable(),
    returnAddress: connectReturnAddressSchema
  }),
  z.object({
    prompt: z.literal('consent'),
    /** The name the Agent registered with, or null when it gave none. */
    agentName: z.string().nullable(),
    /**
     * The display name of the Account the Agent would act as, or null when
     * that Account is no longer let in.
     */
    accountName: z.string().nullable(),
    returnAddress: connectReturnAddressSchema
  }),
  // Nothing is left to ask: the logged-in Account answered this request.
  z.object({
    prompt: z.literal('none'),
    answer: consentChoiceSchema,
    agentName: z.string().nullable()
  })
])

export type ConnectInteraction = z.infer<typeof connectInteractionSchema>
