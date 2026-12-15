import * as z from 'zod'

export const buildingFormSchema = z.enum(['brick'])

export type BuildingForm = z.infer<typeof buildingFormSchema>
