import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'

export class StageSkippedError extends Error {
  override name = 'StageSkippedError'
  statusCode = 409

  constructor(from: LifecycleStage, to: LifecycleStage) {
    super(
      `The Idea cannot move from ${from} straight to ${to}; it moves forward one stage at a time`
    )
  }
}
