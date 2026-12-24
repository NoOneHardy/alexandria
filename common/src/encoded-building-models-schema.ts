import * as z from 'zod'

const modelSchema = z.base64()

export const encodedBuildingModelsSchema = z.object({
  shaped: modelSchema.describe('The Shaped model, a GLB file in base64'),
  ready: modelSchema.describe('The Ready model, a GLB file in base64'),
  graduated: modelSchema.describe('The Graduated model, a GLB file in base64')
})

export type EncodedBuildingModels = z.infer<typeof encodedBuildingModelsSchema>
