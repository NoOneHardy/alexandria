import * as z from 'zod'
import {TITLE_MAX_LENGTH} from './title-max-length.ts'

export const titleSchema = z.string().trim().min(1).max(TITLE_MAX_LENGTH)
