import {
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {Router, RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {proposalStateSchema} from '@alexandria/common/proposal-state-schema'
import {LongTextComponent} from '../../../shared/components/long-text/long-text.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {DayLabelPipe} from '../../../shared/pipes/day-label.pipe'
import {FormsService} from '../../../shared/services/forms.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {LostFocusService} from '../../../shared/services/lost-focus.service'
import {MessageService} from '../../../shared/services/message.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {SessionService} from '../../../shared/services/session.service'
import type {ClosedProposal} from '../../models/closed-proposal'
import type {MergeDecision} from '../../models/merge-decision'
import {buildMergeAddress} from '../../services/build-merge-address'
import {explainClosedProposal} from '../../services/explain-closed-proposal'
import {findMergeOrigin} from '../../services/find-merge-origin'
import {MergeDecisionService} from '../../services/merge-decision.service'
import {MergeDraftsService} from '../../services/merge-drafts.service'
import {MergeEditsService} from '../../services/merge-edits.service'
import {MergeComparisonComponent} from '../merge-comparison/merge-comparison.component'
import {MergeDecisionComponent} from '../merge-decision/merge-decision.component'
import {MergePlaceholderComponent} from '../merge-placeholder/merge-placeholder.component'
import {MergeWayBackComponent} from '../merge-way-back/merge-way-back.component'
import {ProposedSparkComponent} from '../proposed-spark/proposed-spark.component'

/**
 * A Merge that an Agent proposes, compared and decided like a Merge by hand, or
 * why it can't be decided any more.
 */
@Component({
  selector: 'alx-merge-proposal',
  imports: [
    DayLabelPipe,
    LongTextComponent,
    MergeComparisonComponent,
    MergeDecisionComponent,
    MergePlaceholderComponent,
    MergeWayBackComponent,
    PageFocusDirective,
    ProposedSparkComponent,
    RouterLink
  ],
  providers: [FormsService, MergeDecisionService],
  templateUrl: './merge-proposal.component.html',
  styleUrl: './merge-proposal.component.scss'
})
export class MergeProposalComponent {
  protected readonly decision = inject(MergeDecisionService)
  private readonly ideas = inject(IdeasService)
  private readonly proposals = inject(ProposalsService)
  private readonly mergeDrafts = inject(MergeDraftsService)
  private readonly edits = inject(MergeEditsService)
  private readonly session = inject(SessionService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)
  private readonly lostFocus = inject(LostFocusService)
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  readonly proposalId = input.required<string>()
  /** What led here, from `?from=` in the address. */
  readonly from = input<string>()
  protected readonly state = signal<
    | 'loading'
    | 'loaded'
    | 'not-loaded'
    | 'proposals-not-loaded'
    | 'closed'
    | 'gone'
  >('loading')
  protected readonly closed = signal<ClosedProposal | null>(null)
  protected readonly origin = computed(() =>
    findMergeOrigin(this.from(), this.ideas.ideas())
  )
  private latestLoadNumber = 0

  constructor() {
    effect(() => {
      this.proposalId()
      untracked(() => {
        void this.load()
      })
    })
    this.decision.ended.pipe(takeUntilDestroyed()).subscribe((decision) => {
      void this.goOnAfter(decision)
    })
  }

  private async load(): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    const proposalId = this.proposalId()
    this.decision.hide()
    this.closed.set(null)
    this.state.set('loading')
    const [ideasRead, proposalRead] = await Promise.allSettled([
      this.ideas.load(),
      this.findProposal(proposalId)
    ])
    if (loadNumber !== this.latestLoadNumber || this.destroyRef.destroyed) {
      return
    }
    if (ideasRead.status === 'rejected') this.state.set('not-loaded')
    else if (proposalRead.status === 'rejected') {
      this.state.set('proposals-not-loaded')
    } else this.showProposal(proposalRead.value)
  }

  /** Goes on with the Proposal, and what was edited, in a Merge by hand. */
  protected async mergeByHand(
    proposal: MergeProposal,
    ideas: Idea[]
  ): Promise<void> {
    const {mergeId, replaced} = this.mergeDrafts.startFromProposal(
      proposal,
      ideas,
      this.edits.read(proposal.id)
    )
    await this.router.navigate([...buildMergeAddress(mergeId)], {
      queryParams: {from: this.from()}
    })
    if (replaced === null) return
    this.messages.show({
      text: 'Title and Core Statement replaced',
      undo: {
        run: () => {
          this.mergeDrafts.restore(mergeId, replaced)
          return Promise.resolve(true)
        },
        undoneText: 'Your text is back'
      }
    })
  }

  protected async loadAgain(): Promise<void> {
    await this.load()
    // What was pressed is gone with what it stood in.
    this.lostFocus.moveTo(() => this.heading()?.nativeElement)
  }

  private showProposal(proposal: MergeProposal | null): void {
    if (proposal === null) {
      this.state.set('gone')
    } else if (proposal.state === proposalStateSchema.enum.open) {
      this.decision.show(proposal, this.ideas.ideas())
      this.state.set('loaded')
    } else {
      this.closed.set(this.describeClosed(proposal, this.ideas.ideas()))
      this.state.set('closed')
    }
  }

  private describeClosed(
    proposal: MergeProposal,
    ideas: readonly Idea[]
  ): ClosedProposal {
    return {
      proposal,
      reason: explainClosedProposal(proposal, ideas, this.session.account()),
      writtenTexts: this.edits.read(proposal.id),
      writtenRejection: this.edits.readRejectionReason(proposal.id),
      // Whoever decided it wanted it that way.
      mergeableIdeas:
        proposal.state === proposalStateSchema.enum.stale
          ? ideas.filter(
              (idea) =>
                isMergeableIdea(idea) &&
                proposal.originals.some(({id}) => id === idea.id)
            )
          : []
    }
  }

  // Most are open, so the ones decided or stale are only read for the others.
  private async findProposal(
    proposalId: string
  ): Promise<MergeProposal | null> {
    const find = (proposals: Proposal[]) =>
      proposals.find(({id}) => id === proposalId)
    const found =
      find(await this.proposals.listOpen()) ?? find(await this.proposals.list())
    return found?.kind === proposalKindSchema.enum.merge ? found : null
  }

  private async goOnAfter(decision: MergeDecision): Promise<void> {
    if (decision.kind === 'overtaken') {
      await this.loadAgain()
      return
    }
    const address =
      decision.kind === 'rejected'
        ? this.origin().address
        : decision.newIdea === null
          ? ['/ideas']
          : ['/ideas', decision.newIdea.id]
    // Back would lead to a Proposal that is decided.
    await this.router.navigate([...address], {replaceUrl: true})
    this.messages.show({text: decision.text})
  }
}
