import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {
  form,
  FormField,
  FormRoot,
  type ValidationError
} from '@angular/forms/signals'
import {Router, RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'
import {mergeIdeasSchema} from '@alexandria/common/merge-ideas-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {RadioChoiceDirective} from '../../../shared/directives/radio-choice.directive'
import {countNoun} from '../../../shared/services/count-noun'
import {IdeasService} from '../../../shared/services/ideas.service'
import {MessageService} from '../../../shared/services/message.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/idea-title-taken-message'
import type {MergeRefusal} from '../../models/merge-refusal'
import {IdeaChangesService} from '../../services/idea-changes.service'
import {describeLeftOut} from '../../services/describe-left-out'
import {findMergeOf} from '../../services/find-merge-of'
import {describeChangedIdeas} from '../../services/describe-changed-ideas'
import {findMergeTitleRefusal} from '../../services/find-merge-title-refusal'
import {TITLE_OF_ORIGINAL_MESSAGE} from '../../services/title-of-original-message'
import {buildMergeAddress} from '../../services/build-merge-address'
import {buildProposalMergeId} from '../../services/build-proposal-merge-id'
import {MergeDraftsService} from '../../services/merge-drafts.service'
import {validateMergeIdeas} from '../../validation/validate-merge-ideas'
import {findMergeOrigin} from '../../services/find-merge-origin'
import {MergeComparisonComponent} from '../merge-comparison/merge-comparison.component'
import {MergeConfirmationComponent} from '../merge-confirmation/merge-confirmation.component'
import {MergePlaceholderComponent} from '../merge-placeholder/merge-placeholder.component'
import {MergeTextsComponent} from '../merge-texts/merge-texts.component'
import {MergeWayBackComponent} from '../merge-way-back/merge-way-back.component'
import {MergePickerComponent} from '../merge-picker/merge-picker.component'

const ideaTypeFieldSchema = mergeIdeasSchema.shape.ideaType

/**
 * A Merge by hand: the Ideas with what goes along and what stays behind, and
 * the new Spark. What is chosen and typed is kept as a draft until it is
 * merged or cancelled.
 */
@Component({
  selector: 'alx-merge-ideas',
  imports: [
    FormField,
    FormRoot,
    IconComponent,
    MergeComparisonComponent,
    MergeConfirmationComponent,
    MergePickerComponent,
    MergePlaceholderComponent,
    MergeTextsComponent,
    MergeWayBackComponent,
    PageFocusDirective,
    RadioChoiceDirective,
    RouterLink
  ],
  templateUrl: './merge-ideas.component.html',
  styleUrl: './merge-ideas.component.scss'
})
export class MergeIdeasComponent {
  private readonly ideas = inject(IdeasService)
  private readonly proposals = inject(ProposalsService)
  private readonly drafts = inject(MergeDraftsService)
  private readonly ideaChanges = inject(IdeaChangesService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  private readonly document = inject(DOCUMENT)
  private readonly destroyRef = inject(DestroyRef)
  /** The Idea the Merge was started from, if it was an Idea. */
  readonly ideaId = input<string>()
  /** The Proposal it was started from otherwise. */
  readonly proposalId = input<string>()
  /** What led here when it is something else, from `?from=` in the address. */
  readonly from = input<string>()
  // Names the draft.
  private readonly mergeId = computed(() => {
    const proposalId = this.proposalId()
    return proposalId === undefined
      ? (this.ideaId() ?? '')
      : buildProposalMergeId(proposalId)
  })
  protected readonly startedFromOpenProposal = signal(false)
  protected readonly ideaTypes = ideaTypeFieldSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly describeLeftOut = describeLeftOut
  protected readonly allIdeas = this.ideas.ideas
  protected readonly state = signal<
    'loading' | 'loaded' | 'not-loaded' | 'gone'
  >('loading')
  private readonly draft = signal<MergeIdeasDraft>(buildEmptyDraft())
  protected readonly form = form(
    this.draft,
    (draft) => {
      validateMergeIdeas(draft, (title) =>
        findMergeTitleRefusal(title, this.originals(), this.allIdeas())
      )
    },
    {
      submission: {
        action: () => this.merge(),
        onInvalid: () => {
          this.focusFirstError()
        }
      }
    }
  )
  // The Ideas as the person sees them. The list may be read again meanwhile, as
  // after capturing over this view: a change must not slip in unnamed, so the
  // Merge sends the versions shown here and is refused.
  private readonly shownIdeas = signal<ReadonlyMap<string, Idea>>(new Map())
  protected readonly originals = computed(() => {
    const ideas = this.allIdeas()
    const shown = this.shownIdeas()
    return this.draft().ideas.flatMap(({id}) => {
      const listed = ideas.find((idea) => idea.id === id)
      if (listed === undefined || !isMergeableIdea(listed)) return []
      return shown.get(id) ?? listed
    })
  })
  private readonly sharedIdeaType = computed(() => {
    const [first, ...others] = this.originals()
    if (others.some(({ideaType}) => ideaType !== first?.ideaType)) return null
    return ideaTypeFieldSchema.safeParse(first?.ideaType).data ?? null
  })
  /** Where "Cancel" and the way back lead. */
  protected readonly origin = computed(() =>
    findMergeOrigin(this.from() ?? this.ideaId(), this.allIdeas())
  )
  protected readonly leftOutTitles = signal<string[]>([])
  protected readonly leftOutNotice = computed(() => {
    const titles = this.leftOutTitles()
    // Beside the button that found it out, the refusal says the same.
    const refusal = this.refusal()
    const isSaidBelow =
      refusal?.kind === 'overtaken' && refusal.leftOut.length > 0
    return titles.length === 0 || isSaidBelow
      ? null
      : `${describeLeftOut(titles)}.`
  })
  protected readonly tooFewError = computed(() => {
    const ideas = this.form.ideas()
    return ideas.touched() ? (ideas.errors()[0]?.message ?? null) : null
  })
  protected readonly announcement = signal('')
  protected readonly refusal = signal<MergeRefusal | null>(null)
  protected readonly changes = computed(() => {
    const refusal = this.refusal()
    return describeChangedIdeas(
      refusal?.kind === 'overtaken' ? refusal.changed : []
    )
  })
  protected readonly merging = signal(false)
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private readonly picker = viewChild(MergePickerComponent)
  private readonly mergeButton =
    viewChild<ElementRef<HTMLButtonElement>>('mergeButton')
  private readonly confirmation = viewChild.required(MergeConfirmationComponent)
  // Whose draft the form holds: null until it is read, and once the Merge has
  // ended and there is nothing left to keep.
  private draftOwnerId: string | null = null

  constructor() {
    effect(() => {
      const mergeId = this.mergeId()
      untracked(() => {
        this.openDraft(mergeId)
      })
      void this.load()
      void this.loadProposal()
    })
    effect(() => {
      if (this.state() !== 'loaded') return
      const originalIds = new Set(this.originals().map(({id}) => id))
      const lost = this.draft().ideas.filter(({id}) => !originalIds.has(id))
      if (lost.length > 0) {
        untracked(() => {
          this.leaveOutLost(lost)
        })
      }
    })
    effect(() => {
      if (this.state() !== 'loaded') return
      const shared = this.sharedIdeaType()
      untracked(() => {
        const ideaType = this.form.ideaType()
        // What the person chose stays.
        if (!ideaType.dirty()) ideaType.value.set(shared)
      })
    })
    effect(() => {
      const draft = this.buildDraft()
      if (this.draftOwnerId !== null) this.drafts.keep(this.draftOwnerId, draft)
    })
  }

  protected async load(): Promise<void> {
    const mergeId = this.mergeId()
    this.state.set('loading')
    try {
      await this.ideas.load()
    } catch {
      if (mergeId === this.mergeId()) this.state.set('not-loaded')
      return
    }
    if (mergeId !== this.mergeId()) return
    this.showCurrentVersions()
    const isGone =
      this.drafts.read(mergeId) === null &&
      this.allIdeas().every(({id}) => id !== this.ideaId())
    this.state.set(isGone ? 'gone' : 'loaded')
    if (!isGone) this.startWithSearch()
  }

  // A Merge started from a Proposal goes on without it.
  private async loadProposal(): Promise<void> {
    const proposalId = this.proposalId()
    this.startedFromOpenProposal.set(false)
    if (proposalId === undefined) return
    const openProposals = await this.proposals.listOpen().catch(() => [])
    if (proposalId !== this.proposalId()) return
    this.startedFromOpenProposal.set(
      openProposals.some(({id}) => id === proposalId)
    )
  }

  protected add(idea: Idea): void {
    this.shownIdeas.update((shown) => new Map(shown).set(idea.id, idea))
    this.changeIdeas((ideas) => [...ideas, {id: idea.id, title: idea.title}])
    this.announceChoice(`${idea.title} added`)
  }

  protected leaveOut(idea: Idea): void {
    this.changeIdeas((ideas) => ideas.filter(({id}) => id !== idea.id))
    this.announceChoice(`${idea.title} left out`)
    // Its button is gone with it.
    this.picker()?.focusSearch()
  }

  protected useCoreStatement({title, coreStatement}: Idea): void {
    const field = this.form.coreStatement()
    const before = field.value()
    field.value.set(coreStatement)
    if (before.trim() === '' || before === coreStatement) {
      this.messages.show({text: `Core Statement of “${title}” taken over`})
      return
    }
    this.messages.show({
      text: 'Core Statement replaced',
      undo: {
        run: () => {
          field.value.set(before)
          return Promise.resolve(true)
        },
        undoneText: 'Your text is back'
      }
    })
  }

  protected async cancel(): Promise<void> {
    if (this.merging()) return
    const mergeId = this.mergeId()
    const from = this.from()
    const draft = this.buildDraft()
    this.draftOwnerId = null
    this.drafts.discard(mergeId)
    const origin = this.origin()
    await this.router.navigate([...origin.address])
    if (!this.drafts.isStarted(draft)) return
    this.messages.show({
      text: 'Merge discarded',
      undo: {
        run: () => {
          this.drafts.keep(mergeId, draft)
          return this.router.navigate([...buildMergeAddress(mergeId)], {
            queryParams: {from}
          })
        },
        undoneText: 'Your Merge is back'
      }
    })
  }

  protected async loadNewVersion(): Promise<void> {
    const mergeId = this.mergeId()
    try {
      await this.ideas.load()
    } catch {
      if (this.isShown(mergeId)) this.refusal.set({kind: 'failed'})
      return
    }
    if (!this.isShown(mergeId)) return
    this.showCurrentVersions()
    this.refusal.set(null)
    // The button is gone with what it stood in.
    this.focusMergeButton()
    this.messages.show({text: 'The Ideas are up to date'})
  }

  // The person may go on while something is answered, also to another Merge,
  // which keeps this component.
  private isShown(mergeId: string): boolean {
    return !this.destroyRef.destroyed && mergeId === this.mergeId()
  }

  private showCurrentVersions(): void {
    this.shownIdeas.set(new Map(this.allIdeas().map((idea) => [idea.id, idea])))
  }

  private openDraft(mergeId: string): void {
    const kept = this.drafts.read(mergeId)
    this.draftOwnerId = null
    this.leftOutTitles.set([])
    this.refusal.set(null)
    this.merging.set(false)
    this.announcement.set('')
    const ideaId = this.ideaId()
    this.form().reset(
      kept ?? {
        ...buildEmptyDraft(),
        ideas: ideaId === undefined ? [] : [{id: ideaId, title: ''}]
      }
    )
    if (kept !== null && kept.ideaType !== null) {
      this.form.ideaType().markAsDirty()
    }
    this.draftOwnerId = mergeId
  }

  // The Idea Type is only worth keeping when the person chose it: any other
  // follows from the Ideas.
  private buildDraft(): MergeIdeasDraft {
    const draft = this.draft()
    const titles = new Map(this.originals().map(({id, title}) => [id, title]))
    return {
      ...draft,
      ideas: draft.ideas.map(({id, title}) => ({
        id,
        title: titles.get(id) ?? title
      })),
      ideaType: this.form.ideaType().dirty() ? draft.ideaType : null
    }
  }

  private changeIdeas(
    change: (ideas: MergeIdeasDraft['ideas']) => MergeIdeasDraft['ideas']
  ): void {
    this.draft.update((draft) => ({...draft, ideas: change(draft.ideas)}))
    this.leftOutTitles.set([])
  }

  private leaveOutLost(lost: MergeIdeasDraft['ideas']): void {
    const lostIds = new Set(lost.map(({id}) => id))
    this.draft.update((draft) => ({
      ...draft,
      ideas: draft.ideas.filter(({id}) => !lostIds.has(id))
    }))
    this.leftOutTitles.update((titles) => [
      ...titles,
      ...lost.map(({id, title}) => this.nameLost(id, title))
    ])
  }

  private nameLost(ideaId: string, titleBefore: string): string {
    const listed = this.allIdeas().find(({id}) => id === ideaId)
    return listed?.title ?? (titleBefore || 'A deleted Idea')
  }

  private announceChoice(change: string): void {
    const count = this.draft().ideas.length
    this.announcement.set(
      `${change}, ${countNoun(count, 'Idea') ?? 'no Idea'} chosen`
    )
  }

  private async merge(): Promise<ValidationError.WithFieldTree | undefined> {
    const mergeId = this.mergeId()
    this.refusal.set(null)
    const originals = this.originals()
    const {title, coreStatement, ideaType} = this.draft()
    if (ideaType === null) return undefined
    const newIdea = {
      title: title.trim(),
      coreStatement: coreStatement.trim(),
      ideaType
    }
    const confirmed = await this.confirmation().confirm(
      originals,
      newIdea.title,
      'Merge for good'
    )
    if (!confirmed) return undefined
    if (!this.isShown(mergeId)) return undefined
    this.merging.set(true)
    try {
      const outcome = await this.ideas
        .merge(originals, newIdea)
        .catch(() => null)
      if (outcome?.status === 'saved') {
        await this.showNewIdea(outcome.value, originals.length, mergeId)
        return undefined
      }
      if (outcome?.status === 'title-taken' && this.isShown(mergeId)) {
        this.focusFirstError()
        return {
          fieldTree: this.form.title,
          kind: 'taken',
          message: originals.some(({id}) => id === outcome.holderId)
            ? TITLE_OF_ORIGINAL_MESSAGE
            : IDEA_TITLE_TAKEN_MESSAGE
        }
      }
      await this.explainRefusal(originals, newIdea.title, mergeId)
      return undefined
    } finally {
      if (this.isShown(mergeId)) this.merging.set(false)
    }
  }

  private async showNewIdea(
    newIdea: Idea,
    count: number,
    mergeId: string
  ): Promise<void> {
    const text = `${String(count)} Ideas merged into “${newIdea.title}”`
    const isShown = this.isShown(mergeId)
    if (isShown) this.draftOwnerId = null
    this.drafts.discard(mergeId)
    // Whoever went on meanwhile stays where they are.
    if (!isShown) {
      this.messages.show({
        text,
        actions: [
          {
            label: 'Open the Idea',
            run: () => void this.router.navigate(['/ideas', newIdea.id])
          }
        ]
      })
      return
    }
    // Back would lead to a Merge that is done.
    await this.router.navigate(['/ideas', newIdea.id], {replaceUrl: true})
    this.messages.show({text})
  }

  // Reads the Ideas again to find out why nothing was merged, or that it was
  // and only the answer got lost.
  private async explainRefusal(
    originals: Idea[],
    title: string,
    mergeId: string
  ): Promise<void> {
    const current = await this.ideas.list().catch(() => null)
    const newIdea = findMergeOf(originals, title, current ?? [])
    if (newIdea !== null) {
      await this.showNewIdea(newIdea, originals.length, mergeId)
      return
    }
    if (!this.isShown(mergeId)) {
      this.messages.show({
        text: 'The Ideas were not merged. Your Merge is kept.'
      })
      return
    }
    const refusal: MergeRefusal =
      current === null
        ? {kind: 'failed'}
        : await this.findRefusal(originals, current)
    if (this.isShown(mergeId)) this.refusal.set(refusal)
  }

  private async findRefusal(
    originals: Idea[],
    current: Idea[]
  ): Promise<MergeRefusal> {
    const mergeable = current.filter(isMergeableIdea)
    const lost = originals.filter(({id}) =>
      mergeable.every((idea) => idea.id !== id)
    )
    const changed = this.ideaChanges.listChangedIdeas(originals, mergeable)
    if (lost.length === 0 && changed.length === 0) return {kind: 'failed'}
    // The lost ones leave the Merge with the new list.
    if (lost.length > 0) await this.ideas.load().catch(() => undefined)
    return {
      kind: 'overtaken',
      leftOut: lost.map(({title}) => title),
      changed
    }
  }

  // With fewer than two Ideas, the next thing to do is to find another one.
  private startWithSearch(): void {
    if (this.draft().ideas.length > 1) return
    afterNextRender(
      () => {
        const focused = this.document.activeElement
        if (
          focused === this.document.body ||
          focused === this.heading()?.nativeElement
        ) {
          this.picker()?.focusSearch()
        }
      },
      {injector: this.injector}
    )
  }

  private focusMergeButton(): void {
    this.mergeButton()?.nativeElement.focus()
  }

  // Waits for the next rendering, which shows the errors.
  private focusFirstError(): void {
    afterNextRender(
      () => {
        if (this.form.ideas().invalid()) {
          this.picker()?.focusSearch()
          return
        }
        const {title, coreStatement, ideaType} = this.form
        ;[title(), coreStatement(), ideaType()]
          .find((field) => field.invalid())
          ?.focusBoundControl()
      },
      {injector: this.injector}
    )
  }
}

function buildEmptyDraft(): MergeIdeasDraft {
  return {ideas: [], title: '', coreStatement: '', ideaType: null}
}
