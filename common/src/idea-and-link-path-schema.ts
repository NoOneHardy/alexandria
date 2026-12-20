import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'

export const ideaAndLinkPathSchema = ideaIdSchema.extend({
  linkId: z.string()
})
