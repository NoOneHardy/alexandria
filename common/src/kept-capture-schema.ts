import * as z from 'zod'
import {captureIdeaDraftSchema} from './capture-idea-draft-schema.ts'
import {captureIdeaSchema} from './capture-idea-schema.ts'

/** What the browser keeps of an open capture form while the person logs in again. */
export const keptCaptureSchema = z.object({
  draft: captureIdeaDraftSchema,
  /** Whether the end of the session kept the Idea from being captured. */
  interrupted: z.boolean(),
  /** A try whose answer was lost, so that nobody knows whether it was saved. */
  lostTry: captureIdeaSchema.nullable()
})

export type KeptCapture = z.infer<typeof keptCaptureSchema>
