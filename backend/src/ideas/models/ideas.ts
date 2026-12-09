import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Actor} from '../../shared/models/actor.ts'

export interface Ideas {
  capture(actor: Actor, input: CaptureIdea): Idea
  list(): Idea[]
}
