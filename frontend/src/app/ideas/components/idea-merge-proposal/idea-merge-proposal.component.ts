import {Component, computed, input} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {buildMergeProposalAddress} from '../../../shared/services/build-merge-proposal-address'
import {joinTitles} from '../../../shared/services/join-titles'

/**
 * A Merge that an Agent proposes, on the page of one of its Ideas. It is decided
 * in the merge view, since one Idea is a poor place to judge several.
 */
@Component({
  selector: 'alx-idea-merge-proposal',
  imports: [RouterLink],
  templateUrl: './idea-merge-proposal.component.html',
  styleUrl: './idea-merge-proposal.component.scss'
})
export class IdeaMergeProposalComponent {
  readonly ideaId = input.required<string>()
  readonly proposal = input.required<MergeProposal>()
  /** Whether deciding it is the next action of the page: only one can be. */
  readonly leads = input.required<boolean>()
  protected readonly address = computed(() =>
    buildMergeProposalAddress(this.proposal().id)
  )
  protected readonly otherTitles = computed(() =>
    joinTitles(
      this.proposal()
        .originals.filter(({id}) => id !== this.ideaId())
        .map(({title}) => title)
    )
  )
}
