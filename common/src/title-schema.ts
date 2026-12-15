import * as z from 'zod'
import {foldLineBreaks} from './fold-line-breaks.ts'
import {TITLE_MAX_LENGTH} from './title-max-length.ts'

export const titleSchema = z
  .string()
  .overwrite(foldLineBreaks)
  .trim()
  .min(1)
  .max(TITLE_MAX_LENGTH)
