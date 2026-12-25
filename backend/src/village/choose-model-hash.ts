import type {Idea} from '@alexandria/common/idea-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import {findLifecycleStage} from '@alexandria/common/find-lifecycle-stage'
import type {BuildingModelHashes} from './models/building-model-hashes.ts'

export function chooseModelHash(
  idea: Pick<Idea, 'stage' | 'shelvedFrom'>,
  modelHashes: BuildingModelHashes | undefined
): string | null {
  const {spark, explored} = lifecycleStageSchema.enum
  const stage = findLifecycleStage(idea)
  if (stage === null || stage === spark || stage === explored) return null
  return modelHashes?.[stage] ?? null
}
