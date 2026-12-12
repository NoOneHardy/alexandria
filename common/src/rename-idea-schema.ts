import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {renameIdeaBodySchema} from './rename-idea-body-schema.ts'

export const renameIdeaSchema = ideaIdSchema.extend(renameIdeaBodySchema.shape)

export type RenameIdea = z.infer<typeof renameIdeaSchema>
