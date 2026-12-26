import {Pipe, type PipeTransform} from '@angular/core'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {StreetIdea} from '@alexandria/common/street-idea-schema'

/** The stage of an Idea, or its Idea Type when it stands outside the Lifecycle. */
@Pipe({name: 'stageOrType'})
export class StageOrTypePipe implements PipeTransform {
  transform({stage, ideaType}: Pick<StreetIdea, 'stage' | 'ideaType'>): string {
    return stage === null ? IDEA_TYPE_LABELS[ideaType] : STAGE_LABELS[stage]
  }
}
