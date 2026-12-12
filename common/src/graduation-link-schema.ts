import * as z from 'zod'
import {GRADUATION_LINK_MAX_LENGTH} from './graduation-link-max-length.ts'

export const graduationLinkSchema = z
  .url({protocol: /^https?$/})
  .max(GRADUATION_LINK_MAX_LENGTH)
