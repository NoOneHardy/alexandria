import * as z from 'zod'
import {buildingModelHashSchema} from './building-model-hash-schema.ts'

export const buildingModelPathSchema = z.object({
  modelHash: buildingModelHashSchema
})
