import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  Injector,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {Router, RouterLink} from '@angular/router'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {QUESTION_ANSWER_MAX_LENGTH} from '@alexandria/common/question-answer-max-length'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {ClearOfMessageDirective} from '../../../shared/directives/clear-of-message.directive'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {IdeaNeedTextPipe} from '../../../shared/pipes/idea-need-text.pipe'
import {findIdeaNeed} from '../../../shared/services/find-idea-need'
import {findOriginals} from '../../../shared/services/find-originals'
import {findLatestRefutation} from '../../../shared/services/find-latest-refutation'
import {findNextStage} from '../../../shared/services/find-next-stage'
import {IdeasService} from '../../../shared/services/ideas.service'
import {listOpenBlockingQuestions} from '../../../shared/services/list-open-blocking-questions'
import {listRefutedAssumptions} from '../../../shared/services/list-refuted-assumptions'
import {MessageService} from '../../../shared/services/message.service'
import {RETHINKING_DAYS} from '../../../shared/services/rethinking-days'
import {ScreenSizeService} from '../../../shared/services/screen-size.service'
import {validateCoreStatement} from '../../../shared/validation/validate-core-statement'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {buildMergeProposalAddress} from '../../../shared/services/build-merge-proposal-address'
import type {IdeaPlace} from '../../models/idea-place'
import type {MergeDecision} from '../../models/merge-decision'
import type {NeedsYouEntry} from '../../models/needs-you-entry'
import {DayLabelPipe} from '../../../shared/pipes/day-label.pipe'
import {buildMergedMessage} from '../../services/build-merged-message'
import {buildCurrentStep} from '../../services/build-current-step'
import {buildNextStep} from '../../services/build-next-step'
import {IdeaActionsService} from '../../services/idea-actions.service'
import {IdeaDecisionsService} from '../../services/idea-decisions.service'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {GraduationLinkDraftsService} from '../../services/graduation-link-drafts.service'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {IdeaWritesService} from '../../services/idea-writes.service'
import {NeedsYouService} from '../../services/needs-you.service'
import {OvertakenProposalsService} from '../../services/overtaken-proposals.service'
import {validateQuestionAnswer} from '../../validation/validate-question-answer'
import {CoreStatementProposalComponent} from '../core-statement-proposal/core-statement-proposal.component'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'
import {LostFocusService} from '../../../shared/services/lost-focus.service'
import {StayingPartsPipe} from '../../pipes/staying-parts.pipe'
import {GraduatedResultComponent} from '../graduated-result/graduated-result.component'
import {GraduationFormComponent} from '../graduation-form/graduation-form.component'
import {IdeaRefreshFailureComponent} from '../idea-refresh-failure/idea-refresh-failure.component'
import {MergeGrowthComponent} from '../merge-growth/merge-growth.component'
import {NeedsYouMergeComponent} from '../needs-you-merge/needs-you-merge.component'
import {NeedsYouMissingComponent} from '../needs-you-missing/needs-you-missing.component'
import {nameNeed} from '../../services/name-need'
import {IdeaGrowthComponent} from '../idea-growth/idea-growth.component'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'
import {OvertakenProposalComponent} from '../overtaken-proposal/overtaken-proposal.component'

const {'core-statement-rewrite': rewrite} = proposalKindSchema.enum
const {graduated} = lifecycleStageSchema.enum
const TITLE_ID = 'needs-you-title'

/**
 * The next decision, made right here: a Proposal, a Blocking Question, the move
 * to the next stage or a Refuted Assumption. It stays on its Idea until the
 * person goes on to the next one.
 */
@Component({
  selector: 'alx-needs-you-card',
  imports: [
    IdeaRefreshFailureComponent,
    MergeGrowthComponent,
    NeedsYouMergeComponent,
    NeedsYouMissingComponent,
    ClearOfMessageDirective,
    CoreStatementProposalComponent,
    DayLabelPipe,
    FormOpenerDirective,
    IconComponent,
    DraftFormComponent,
    GraduatedResultComponent,
    GraduationFormComponent,
    IdeaGrowthComponent,
    IdeaNeedTextPipe,
    SaveRefusalComponent,
    OvertakenProposalComponent,
    PageFocusDirective,
    RouterLink,
    StayingPartsPipe
  ],
  templateUrl: './needs-you-card.component.html',
  styleUrl: './needs-you-card.component.scss',
  providers: [
    ideaFormsProviders,
    OvertakenProposalsService,
    IdeaWritesService,
    IdeaActionsService,
    IdeaDecisionsService
  ]
})
export class NeedsYouCardComponent {
  protected readonly needsYou = inject(NeedsYouService)
  protected readonly writes = inject(IdeaWritesService)
  protected readonly actions = inject(IdeaActionsService)
  protected readonly decisions = inject(IdeaDecisionsService)
  protected readonly forms = inject(IdeaFormsService)
  private readonly ideas = inject(IdeasService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  private readonly destroyRef = inject(DestroyRef)
  private readonly lostFocus = inject(LostFocusService)
  private readonly graduationLinks = inject(GraduationLinkDraftsService)
  private readonly graduatedId = signal<string | null>(null)
  protected readonly onPhone = inject(ScreenSizeService).onPhone
  protected readonly titleId = TITLE_ID
  protected readonly stageLabels = STAGE_LABELS
  protected readonly graduatedStage = graduated
  protected readonly rethinkingDays = RETHINKING_DAYS
  protected readonly answerLimit = QUESTION_ANSWER_MAX_LENGTH
  protected readonly coreStatementLimit = CORE_STATEMENT_MAX_LENGTH
  protected readonly validateAnswer = validateQuestionAnswer
  protected readonly validateCoreStatement = validateCoreStatement
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private shownKey: string | null = null
  private shownProposals: Proposal[] | null = null
  protected readonly need = computed(() => {
    const idea = this.writes.idea()
    return idea === null
      ? null
      : findIdeaNeed(idea, this.decisions.proposals(), this.needsYou.openedAt())
  })
  protected readonly name = computed(() => {
    const idea = this.writes.idea()
    return idea === null
      ? {title: '', address: ['/ideas']}
      : nameNeed(idea, this.need())
  })
  protected readonly nextStage = computed(() => {
    const idea = this.writes.idea()
    return idea === null ? null : findNextStage(idea)
  })
  protected readonly currentStep = computed(() => {
    const idea = this.writes.idea()
    return idea === null ? null : buildCurrentStep(idea)
  })
  protected readonly nextStep = computed(() => {
    const idea = this.writes.idea()
    const nextStage = this.nextStage()
    return idea === null || nextStage === null
      ? null
      : buildNextStep(idea, nextStage, this.graduationLinks.read(idea.id))
  })
  protected readonly blockingQuestion = computed(() => {
    const idea = this.writes.idea()
    return idea === null ? undefined : listOpenBlockingQuestions(idea)[0]
  })
  protected readonly answerKey = computed(() =>
    this.forms.buildRowKey(
      'questions',
      this.blockingQuestion()?.id ?? '',
      'answer'
    )
  )
  protected readonly coreStatementKey = computed(() =>
    this.forms.buildKey('core-statement')
  )
  protected readonly nextStageKey = computed(() =>
    this.forms.buildNextStageKey()
  )
  protected readonly movingOn = computed(() =>
    this.forms.isWaitingAtButton(this.nextStageKey())
  )
  protected readonly refutedAssumptions = computed(() => {
    const idea = this.writes.idea()
    return idea === null ? [] : listRefutedAssumptions(idea)
  })
  protected readonly refutedAt = computed(() => {
    const idea = this.writes.idea()
    return idea === null ? null : findLatestRefutation(idea)
  })
  /** The next stage while it still needs something, for which there is a form. */
  protected readonly nextStageLacking = computed(() =>
    (this.writes.idea()?.missingRequirements.length ?? 0) > 0
      ? this.nextStage()
      : null
  )
  /** Whether the Idea just Graduated in the card. */
  protected readonly justGraduated = computed(() => {
    const idea = this.writes.idea()
    return idea?.stage === graduated && idea.id === this.graduatedId()
  })
  /** On the phone "Next" stands beside the one button there is, or below. */
  protected readonly nextStandsBelow = computed(
    () =>
      this.need() === null ||
      this.forms.isAnyOpen() ||
      this.forms.refusal() !== null ||
      this.writes.refreshFailed() ||
      this.decisions.overtakenProposals().length > 0
  )

  private readonly mergeCard = viewChild(NeedsYouMergeComponent)
  protected readonly deciding = computed(
    () => this.writes.saving() || (this.mergeCard()?.deciding() ?? false)
  )
  /** The Merge Proposal the card leads with. */
  protected readonly mergeProposal = computed(() => {
    const need = this.need()
    return need?.kind === 'merge' ? (need.proposals[0] ?? null) : null
  })
  protected readonly originals = computed(() => {
    const proposal = this.mergeProposal()
    return proposal === null ? [] : findOriginals(proposal, this.ideas.ideas())
  })

  constructor() {
    this.writes.connect({
      coreStatementOpenerId: TITLE_ID,
      refreshAfterSave: () => this.refreshAfterSave(),
      reload: async () => {
        await this.reload()
      },
      focusIfLost: () => {
        this.focusTitleIfFocusIsLost()
      },
      showNewStage: () => {
        this.focusTitle()
      }
    })
    effect(() => {
      this.needsYou.lead()
      this.ideas.ideas()
      this.needsYou.openProposals()
      untracked(() => {
        this.showLead()
      })
    })
    this.forms.newVersionRequested.pipe(takeUntilDestroyed()).subscribe(() => {
      void this.loadNewVersion()
    })
  }

  focusTitle(): void {
    // The page may have been left while a change was on its way.
    if (this.destroyRef.destroyed) return
    afterNextRender(
      () => this.heading()?.nativeElement.focus({preventScroll: true}),
      {injector: this.injector}
    )
  }

  protected showNext(): void {
    // The answer to a change must find its Idea still here.
    if (this.deciding()) return
    this.messages.dismiss()
    this.needsYou.showNext()
    this.focusTitle()
  }

  protected async goOnAfterMerge(
    {id}: MergeProposal,
    decision: MergeDecision
  ): Promise<void> {
    if (decision.kind === 'overtaken') {
      // There is room for why, and for what the person had written.
      await this.router.navigate([...buildMergeProposalAddress(id)])
      return
    }
    if (decision.kind === 'approved' && decision.newIdea !== null) {
      this.needsYou.showNewIdea(decision.newIdea.id)
    } else this.needsYou.showNext()
    this.messages.show(
      buildMergedMessage(
        decision.text,
        decision.kind === 'approved' ? decision.newIdea : null,
        (ideaId) => {
          void this.router.navigate(['/ideas', ideaId])
        }
      )
    )
    this.writes.reportRefresh(await this.reload())
    // The decision gave the Ideas new versions, which is no change by others.
    this.mergeCard()?.showCurrentIdeas()
    this.focusTitle()
  }

  protected nameEntry({ideaIds, need}: NeedsYouEntry): string {
    const [ideaId] = ideaIds
    const idea = this.ideas.ideas().find(({id}) => id === ideaId)
    return idea === undefined ? '' : nameNeed(idea, need).title
  }

  protected readonly answerQuestion = (answer: string): Promise<boolean> => {
    const id = this.blockingQuestion()?.id
    return id === undefined
      ? Promise.resolve(false)
      : this.saveInPlace(() => this.actions.answerQuestion({id, answer}))
  }

  protected readonly rewriteCoreStatement = (
    coreStatement: string
  ): Promise<boolean> =>
    this.saveInPlace(() => this.actions.rewriteCoreStatement(coreStatement))

  protected readonly graduate = async (link: string): Promise<boolean> => {
    const ideaId = this.writes.ideaId()
    if (!(await this.actions.graduate(link))) return false
    this.graduatedId.set(ideaId)
    return true
  }

  protected openPlace(place: IdeaPlace): void {
    void this.router.navigate([...this.name().address], {fragment: place})
  }

  protected async refreshAfterSave(): Promise<void> {
    this.forms.clearRefusal()
    this.writes.reportRefresh(await this.reload())
  }

  // What was pressed leaves with what it was for, and the focus with it.
  private async saveInPlace(save: () => Promise<boolean>): Promise<boolean> {
    const saved = await save()
    if (saved) this.focusTitleIfFocusIsLost()
    return saved
  }

  /** Resolves to whether everything could be read. */
  private async reload(): Promise<boolean> {
    try {
      await this.needsYou.refresh()
      return true
    } catch {
      return false
    } finally {
      this.showLead()
    }
  }

  // After an Agent changed the Idea: the forms stay as they are, with what was
  // typed in them.
  private async loadNewVersion(): Promise<void> {
    const ideaId = this.writes.ideaId()
    if (!(await this.reload()) || ideaId !== this.writes.ideaId()) return
    this.forms.clearRefusal()
    this.messages.show({text: 'The Idea is up to date'})
    this.focusTitleIfFocusIsLost()
  }

  private showLead(): void {
    const lead = this.needsYou.lead()
    const idea = this.ideas.ideas().find(({id}) => id === lead?.ideaId)
    if (lead === null || idea === undefined) return
    const goesOn = lead.key !== this.shownKey
    if (goesOn) {
      this.shownKey = lead.key
      this.writes.startOverFor(idea.id)
      this.decisions.startOver()
      const interruptedForm = this.forms.takeInterruptedForm()
      if (interruptedForm !== null) this.forms.open(interruptedForm)
    }
    this.writes.showRead(idea)
    const openProposals = this.needsYou.openProposals()
    // The Ideas may arrive before the Proposals, of which one was just decided.
    if (!goesOn && openProposals === this.shownProposals) return
    this.shownProposals = openProposals
    this.decisions.showProposals(
      this.needsYou.proposalsLoadFailed()
        ? null
        : // A Merge is an entry of its own.
          openProposals.filter((proposal) =>
            lead.mergeProposalId === null
              ? proposal.kind === rewrite && proposal.ideaId === idea.id
              : proposal.id === lead.mergeProposalId
          )
    )
  }

  protected focusTitleIfFocusIsLost(): void {
    this.lostFocus.moveTo(() => this.heading()?.nativeElement)
  }
}
