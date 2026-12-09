import * as z from 'zod'
import {versionSchema} from './version-schema.ts'

export const setQuestionBlockingBodySchema = z.object({
  blocking: z.boolean(),
  version: versionSchema
})

export type SetQuestionBlockingBody = z.input<
  typeof setQuestionBlockingBodySchema
>
