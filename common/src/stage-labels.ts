import type {IdeaStage} from './idea-stage-schema.ts'

export const STAGE_LABELS: Record<IdeaStage, string> = {
  spark: 'Spark',
  explored: 'Explored',
  shaped: 'Shaped',
  ready: 'Ready',
  graduated: 'Graduated',
  shelved: 'Shelved'
}
