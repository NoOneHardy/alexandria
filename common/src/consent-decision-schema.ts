import * as z from 'zod'
import {consentChoiceSchema} from './consent-choice-schema.ts'

export const consentDecisionSchema = z.object({
  decision: consentChoiceSchema
})
