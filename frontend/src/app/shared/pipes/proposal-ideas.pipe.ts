import {Pipe, type PipeTransform} from '@angular/core'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {ProposalIdea} from '../models/proposal-idea'

// A list, since a Merge Proposal will concern several Ideas.
@Pipe({name: 'proposalIdeas'})
export class ProposalIdeasPipe implements PipeTransform {
  transform({ideaId, ideaTitle}: Proposal): ProposalIdea[] {
    return [{id: ideaId, title: ideaTitle}]
  }
}
