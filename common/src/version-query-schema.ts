import * as z from 'zod'
import {versionSchema} from './version-schema.ts'

export const versionQuerySchema = z.object({
  version: z.coerce.number().pipe(versionSchema)
})
