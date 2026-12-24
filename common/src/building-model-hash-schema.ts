import * as z from 'zod'

// The SHA-256 of the model's file.
export const buildingModelHashSchema = z.string().regex(/^[0-9a-f]{64}$/)
