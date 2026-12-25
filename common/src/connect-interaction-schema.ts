import * as z from 'zod'
import {connectReturnAddressSchema} from './connect-return-address-schema.ts'

/** What the connect page at `/connect/<uid>` has to do next. */
export const connectInteractionSchema = z.discriminatedUnion('prompt', [
  z.object({prompt: z.literal('login')}),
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
  })
])

export type ConnectInteraction = z.infer<typeof connectInteractionSchema>
