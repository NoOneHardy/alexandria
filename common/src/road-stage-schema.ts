import * as z from 'zod'

export const roadStageSchema = z.enum([
  'dirt',
  'gravel',
  'small-road',
  'decorated-road',
  'busy-road'
])

export type RoadStage = z.infer<typeof roadStageSchema>
