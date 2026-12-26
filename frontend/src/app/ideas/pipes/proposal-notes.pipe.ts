import {Pipe, type PipeTransform} from '@angular/core'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'

const MOST_TITLES_IN_FULL = 3
const titleList = new Intl.ListFormat('en-GB', {type: 'conjunction'})

@Pipe({name: 'proposalNotes'})
export class ProposalNotesPipe implements PipeTransform {
  /**
   * What the list says at each Idea that open Proposals concern, by the Idea's
   * id. An Idea in both kinds of Proposal shows its own, as the Core Statement
   * is decided on the Idea itself.
   */
  transform(proposals: Proposal[]): ReadonlyMap<string, string> {
    const notes = new Map<string, string>()
    const merges = proposals.filter(
      (proposal) => proposal.kind === proposalKindSchema.enum.merge
    )
    for (const {originals} of merges) {
      for (const {id} of originals) {
        if (id !== null) notes.set(id, describeMerges(id, merges))
      }
    }
    for (const proposal of proposals) {
      if (proposal.kind === proposalKindSchema.enum.merge) continue
      if (proposal.ideaId !== null) {
        notes.set(proposal.ideaId, 'Proposal to decide')
      }
    }
    return notes
  }
}

function describeMerges(ideaId: string, merges: MergeProposal[]): string {
  const ofIdea = merges.filter(({originals}) =>
    originals.some(({id}) => id === ideaId)
  )
  if (ofIdea.length > 1) return `${String(ofIdea.length)} Merges to decide`
  const others = ofIdea.flatMap(({originals}) =>
    originals.filter(({id}) => id !== ideaId).map(({title}) => title)
  )
  return `Merge with ${listTitles(others)} to decide`
}

function listTitles(titles: string[]): string {
  if (titles.length <= MOST_TITLES_IN_FULL) return titleList.format(titles)
  const [first = '', second = ''] = titles
  return `${first}, ${second} and ${String(titles.length - 2)} more`
}
