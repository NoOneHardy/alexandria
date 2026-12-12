import * as z from 'zod'

export const graduationLinkSchema = z.url({protocol: /^https?$/})
