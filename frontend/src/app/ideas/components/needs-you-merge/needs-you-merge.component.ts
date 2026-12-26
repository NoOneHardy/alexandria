import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  untracked
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {RouterLink} from '@angular/router'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {buildMergeProposalAddress} from '../../../shared/services/build-merge-proposal-address'
import {FormsService} from '../../../shared/services/forms.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import type {MergeDecision} from '../../models/merge-decision'
import {listInheritance} from '../../services/list-inheritance'
import {MergeDecisionService} from '../../services/merge-decision.service'
import {summarizeLeftBehind} from '../../services/summarize-left-behind'
import {totalInheritance} from '../../services/total-inheritance'
import {MergeDecisionComponent} from '../merge-decision/merge-decision.component'
import {ProposedSparkComponent} from '../proposed-spark/proposed-spark.component'

/** A Merge Proposal in the card that leads the start page, decided right there. */
@Component({
  selector: 'alx-needs-you-merge',
  imports: [MergeDecisionComponent, ProposedSparkComponent, RouterLink],
  providers: [FormsService, MergeDecisionService],
  templateUrl: './needs-you-merge.component.html',
  styleUrl: './needs-you-merge.component.scss'
})
export class NeedsYouMergeComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly decision = inject(MergeDecisionService)
  readonly proposal = input.required<MergeProposal>()
  readonly decisionEnded = output<MergeDecision>()
  /** Whether a decision is being checked or on its way. */
  readonly deciding = this.decision.deciding
  protected readonly address = computed(() =>
    buildMergeProposalAddress(this.proposal().id)
  )
  protected readonly goesAlong = computed(
    () =>
      totalInheritance(listInheritance(this.decision.originals()))
        .filter(({count}) => count > 0)
        .map(({count, noun}) => `${String(count)} ${noun}`)
        .join(', ') || 'nothing yet'
  )
  protected readonly staysBehind = computed(
    () => summarizeLeftBehind(this.decision.originals()).join(', ') || 'nothing'
  )
  private readonly proposalId = computed(() => this.proposal().id)

  /** For Ideas that were read again after the person's own decision. */
  showCurrentIdeas(): void {
    this.decision.showCurrentIdeas(this.ideas.ideas())
  }

  constructor() {
    // The list may be read again while the Proposal is shown: what changed is
    // then named before the Merge, not slipped in.
    effect(() => {
      this.proposalId()
      untracked(() => {
        this.decision.show(this.proposal(), this.ideas.ideas())
      })
    })
    this.decision.ended.pipe(takeUntilDestroyed()).subscribe((decision) => {
      this.decisionEnded.emit(decision)
    })
  }
}
