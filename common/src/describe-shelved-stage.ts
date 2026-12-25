import type {LifecycleStage} from './lifecycle-stage-schema.ts'
import {STAGE_LABELS} from './stage-labels.ts'

export function describeShelvedStage(
  shelvedFrom: LifecycleStage | null
): string {
  return shelvedFrom === null
    ? STAGE_LABELS.shelved
    : `${STAGE_LABELS.shelved} from ${STAGE_LABELS[shelvedFrom]}`
}
