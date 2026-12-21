import {Pipe, type PipeTransform} from '@angular/core'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {ProposalIdea} from '../models/proposal-idea'

@Pipe({name: 'proposalIdeas'})
export class ProposalIdeasPipe implements PipeTransform {
  transform(proposal: Proposal): ProposalIdea[] {
    return proposal.kind === proposalKindSchema.enum.merge
      ? proposal.originals
      : [{id: proposal.ideaId, title: proposal.ideaTitle}]
  }
}
