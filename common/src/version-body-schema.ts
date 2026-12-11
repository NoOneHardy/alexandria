import * as z from 'zod'
import {versionSchema} from './version-schema.ts'

export const versionBodySchema = z.object({version: versionSchema})

export type VersionBody = z.infer<typeof versionBodySchema>
