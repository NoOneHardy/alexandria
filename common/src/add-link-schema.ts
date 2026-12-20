import type * as z from 'zod'
import {addLinkBodySchema} from './add-link-body-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'

export const addLinkSchema = ideaIdSchema.extend(addLinkBodySchema.shape)

export type AddLink = z.infer<typeof addLinkSchema>
