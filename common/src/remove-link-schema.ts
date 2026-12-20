import type * as z from 'zod'
import {ideaAndLinkPathSchema} from './idea-and-link-path-schema.ts'
import {versionBodySchema} from './version-body-schema.ts'

export const removeLinkSchema = ideaAndLinkPathSchema.extend(
  versionBodySchema.shape
)

export type RemoveLink = z.infer<typeof removeLinkSchema>
