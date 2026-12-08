import * as z from 'zod'

export const consentChoiceSchema = z.enum(['allow', 'deny'])

export type ConsentChoice = z.infer<typeof consentChoiceSchema>
