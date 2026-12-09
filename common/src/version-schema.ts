import * as z from 'zod'

export const versionSchema = z.number().int().positive()
