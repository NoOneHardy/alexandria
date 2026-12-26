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
  type TemplateRef,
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
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import {isSameTitle} from '@alexandria/common/is-same-title'
import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'
import {mergeIdeasSchema} from '@alexandria/common/merge-ideas-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {CoreStatementFieldComponent} from '../../../shared/components/core-statement-field/core-statement-field.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {ClearOfMessageDirective} from '../../../shared/directives/clear-of-message.directive'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {RadioChoiceDirective} from '../../../shared/directives/radio-choice.directive'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {ConfirmationService} from '../../../shared/services/confirmation.service'
import {countNoun} from '../../../shared/services/count-noun'
import {IdeasService} from '../../../shared/services/ideas.service'
import {MessageService} from '../../../shared/services/message.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {SessionService} from '../../../shared/services/session.service'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/idea-title-taken-message'
import type {MergeRefusal} from '../../models/merge-refusal'
import type {StaleProposal} from '../../models/stale-proposal'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import {IdeaChangesService} from '../../services/idea-changes.service'
import {describeLeftOut} from '../../services/describe-left-out'
import {findMergeOf} from '../../services/find-merge-of'
import {joinTitles} from '../../../shared/services/join-titles'
import {listInheritance} from '../../services/list-inheritance'
import {listStaleProposals} from '../../services/list-stale-proposals'
import {MergeDraftsService} from '../../services/merge-drafts.service'
import {totalInheritance} from '../../services/total-inheritance'
import {validateMergeIdeas} from '../../validation/validate-merge-ideas'
import {MergeOriginalComponent} from '../merge-original/merge-original.component'
import {MergePickerComponent} from '../merge-picker/merge-picker.component'

const TITLE_OF_ORIGINAL_MESSAGE =
  'One of the merged Ideas keeps this Title. Choose another one.'
const ideaTypeFieldSchema = mergeIdeasSchema.shape.ideaType

/**
 * A Merge by hand: the Ideas with what goes along and what stays behind, and
 * the new Spark. What is chosen and typed is kept as a draft until it is
 * merged or cancelled.
 */
@Component({
  selector: 'alx-merge-ideas',
  imports: [
    BuildingComponent,
    ClearOfMessageDirective,
    CoreStatementFieldComponent,
    FormField,
    FormRoot,
    IconComponent,
    IdeaBuildingPipe,
    MergeOriginalComponent,
    MergePickerComponent,
    PageFocusDirective,
    RadioChoiceDirective,
    RouterLink,
    StageLabelPipe,
    TitleFieldComponent
  ],
  templateUrl: './merge-ideas.component.html',
  styleUrl: './merge-ideas.component.scss'
})
export class MergeIdeasComponent {
  private readonly ideas = inject(IdeasService)
  private readonly proposals = inject(ProposalsService)
  private readonly drafts = inject(MergeDraftsService)
  private readonly changes = inject(IdeaChangesService)
  private readonly confirmations = inject(ConfirmationService)
  private readonly messages = inject(MessageService)
  private readonly session = inject(SessionService)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  private readonly document = inject(DOCUMENT)
  private readonly destroyRef = inject(DestroyRef)
  /** The Idea the Merge was started from, which also names its draft. */
  readonly ideaId = input.required<string>()
  /** The Idea that led here when it is another one, from `?from=` in the address. */
  readonly from = input<string>()
  protected readonly ideaTypes = ideaTypeFieldSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly describeLeftOut = describeLeftOut
  protected readonly defaultIdeaType = ideaTypeSchema.enum.software
  protected readonly allIdeas = this.ideas.ideas
  protected readonly state = signal<
    'loading' | 'loaded' | 'not-loaded' | 'gone'
  >('loading')
  private readonly draft = signal<MergeIdeasDraft>(buildEmptyDraft())
  protected readonly form = form(
    this.draft,
    (draft) => {
      validateMergeIdeas(draft, (title) => this.findTitleRefusal(title))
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
  protected readonly inheritance = computed(() =>
    listInheritance(this.originals())
  )
  protected readonly ideaCountByProblem = computed(
    () =>
      new Map(
        this.inheritance().problems.map(({problem, ideaCount}) => [
          problem.id,
          ideaCount
        ])
      )
  )
  protected readonly totals = computed(() =>
    totalInheritance(this.inheritance())
  )
  private readonly sharedIdeaType = computed(() => {
    const [first, ...others] = this.originals()
    if (others.some(({ideaType}) => ideaType !== first?.ideaType)) return null
    return ideaTypeFieldSchema.safeParse(first?.ideaType).data ?? null
  })
  /** Where "Cancel" and the way back lead. */
  protected readonly origin = computed(
    () =>
      this.allIdeas().find(({id}) => id === (this.from() ?? this.ideaId())) ??
      null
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
  private readonly changedIdeas = computed(() => {
    const refusal = this.refusal()
    return refusal?.kind === 'overtaken' ? refusal.changed : []
  })
  /** The change, when there was a single one that one sentence can say. */
  private readonly changedOnce = computed(() => {
    const [first, ...others] = this.changedIdeas()
    return first === undefined || first.onlyChange === null || others.length > 0
      ? null
      : `${first.onlyChange} on “${first.title}”`
  })
  protected readonly changeSentence = computed(
    () =>
      this.changedOnce() ??
      `${joinTitles(this.changedIdeas().map(({title}) => title))} changed`
  )
  protected readonly listedChanges = computed(() => {
    if (this.changedOnce() !== null) return []
    const ideas = this.changedIdeas()
    return ideas.flatMap(({title, onlyChange, changes}) =>
      (onlyChange === null ? changes : [onlyChange]).map((change) =>
        ideas.length > 1 ? `“${title}”: ${change}` : change
      )
    )
  })
  protected readonly merging = signal(false)
  protected readonly staleProposals = signal<StaleProposal[]>([])
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private readonly picker = viewChild(MergePickerComponent)
  private readonly mergeButton =
    viewChild<ElementRef<HTMLButtonElement>>('mergeButton')
  private readonly consequences =
    viewChild.required<TemplateRef<unknown>>('consequences')
  // Whose draft the form holds: null until it is read, and once the Merge has
  // ended and there is nothing left to keep.
  private draftOwnerId: string | null = null

  constructor() {
    effect(() => {
      const ideaId = this.ideaId()
      untracked(() => {
        this.openDraft(ideaId)
      })
      void this.load()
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
    const ideaId = this.ideaId()
    this.state.set('loading')
    try {
      await this.ideas.load()
    } catch {
      if (ideaId === this.ideaId()) this.state.set('not-loaded')
      return
    }
    if (ideaId !== this.ideaId()) return
    this.showCurrentVersions()
    const isGone =
      this.drafts.read(ideaId) === null &&
      this.allIdeas().every(({id}) => id !== ideaId)
    this.state.set(isGone ? 'gone' : 'loaded')
    if (!isGone) this.startWithSearch()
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
    const startIdeaId = this.ideaId()
    const from = this.from()
    const draft = this.buildDraft()
    this.draftOwnerId = null
    this.drafts.discard(startIdeaId)
    const origin = this.origin()
    await this.router.navigate(
      origin === null ? ['/ideas'] : ['/ideas', origin.id]
    )
    if (!this.drafts.isStarted(draft)) return
    this.messages.show({
      text: 'Merge discarded',
      undo: {
        run: () => {
          this.drafts.keep(startIdeaId, draft)
          return this.router.navigate(['/ideas', startIdeaId, 'merge'], {
            queryParams: {from}
          })
        },
        undoneText: 'Your Merge is back'
      }
    })
  }

  protected async loadNewVersion(): Promise<void> {
    const startIdeaId = this.ideaId()
    try {
      await this.ideas.load()
    } catch {
      if (this.isShown(startIdeaId)) this.refusal.set({kind: 'failed'})
      return
    }
    if (!this.isShown(startIdeaId)) return
    this.showCurrentVersions()
    this.refusal.set(null)
    // The button is gone with what it stood in.
    this.focusMergeButton()
    this.messages.show({text: 'The Ideas are up to date'})
  }

  // The person may go on while something is answered, also to another Merge,
  // which keeps this component.
  private isShown(startIdeaId: string): boolean {
    return !this.destroyRef.destroyed && startIdeaId === this.ideaId()
  }

  private showCurrentVersions(): void {
    this.shownIdeas.set(new Map(this.allIdeas().map((idea) => [idea.id, idea])))
  }

  private openDraft(ideaId: string): void {
    const kept = this.drafts.read(ideaId)
    this.draftOwnerId = null
    this.leftOutTitles.set([])
    this.refusal.set(null)
    this.merging.set(false)
    this.announcement.set('')
    this.form().reset(
      kept ?? {...buildEmptyDraft(), ideas: [{id: ideaId, title: ''}]}
    )
    if (kept !== null && kept.ideaType !== null) {
      this.form.ideaType().markAsDirty()
    }
    this.draftOwnerId = ideaId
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

  private findTitleRefusal(title: string): string | null {
    const hasTitle = (idea: Idea): boolean => isSameTitle(idea.title, title)
    if (this.originals().some(hasTitle)) return TITLE_OF_ORIGINAL_MESSAGE
    return this.allIdeas().some(hasTitle) ? IDEA_TITLE_TAKEN_MESSAGE : null
  }

  private async merge(): Promise<ValidationError.WithFieldTree | undefined> {
    const startIdeaId = this.ideaId()
    this.refusal.set(null)
    const originals = this.originals()
    const {title, coreStatement, ideaType} = this.draft()
    if (ideaType === null) return undefined
    const newIdea = {
      title: title.trim(),
      coreStatement: coreStatement.trim(),
      ideaType
    }
    if (!(await this.confirm(originals, newIdea.title))) return undefined
    if (!this.isShown(startIdeaId)) return undefined
    this.merging.set(true)
    try {
      const outcome = await this.ideas
        .merge(originals, newIdea)
        .catch(() => null)
      if (outcome?.status === 'saved') {
        await this.showNewIdea(outcome.value, originals.length, startIdeaId)
        return undefined
      }
      if (outcome?.status === 'title-taken' && this.isShown(startIdeaId)) {
        this.focusFirstError()
        return {
          fieldTree: this.form.title,
          kind: 'taken',
          message: originals.some(({id}) => id === outcome.holderId)
            ? TITLE_OF_ORIGINAL_MESSAGE
            : IDEA_TITLE_TAKEN_MESSAGE
        }
      }
      await this.explainRefusal(originals, newIdea.title, startIdeaId)
      return undefined
    } finally {
      if (this.isShown(startIdeaId)) this.merging.set(false)
    }
  }

  private async confirm(originals: Idea[], title: string): Promise<boolean> {
    // Read now, so that the confirmation names those made meanwhile, too.
    // Without the Proposals the Ideas can still be merged.
    const openProposals = await this.proposals.listOpen().catch(() => [])
    // On the login page, which is on its way then, nothing can be confirmed.
    if (this.destroyRef.destroyed || this.session.endedWithoutLogOut()) {
      return false
    }
    this.staleProposals.set(
      listStaleProposals(
        originals.map(({id}) => id),
        openProposals
      )
    )
    return this.confirmations.confirm({
      title: `Merge ${String(originals.length)} Ideas into “${title}”?`,
      message:
        'These Ideas will be frozen. They stay as a record that can’t be changed:',
      details: this.consequences(),
      confirmLabel: 'Merge for good',
      cancelLabel: 'Not yet',
      panelClass: 'alx-dialog-consequences',
      deletes: false
    })
  }

  private async showNewIdea(
    newIdea: Idea,
    count: number,
    startIdeaId: string
  ): Promise<void> {
    const text = `${String(count)} Ideas merged into “${newIdea.title}”`
    const isShown = this.isShown(startIdeaId)
    if (isShown) this.draftOwnerId = null
    this.drafts.discard(startIdeaId)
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
    startIdeaId: string
  ): Promise<void> {
    const current = await this.ideas.list().catch(() => null)
    const newIdea = findMergeOf(originals, title, current ?? [])
    if (newIdea !== null) {
      await this.showNewIdea(newIdea, originals.length, startIdeaId)
      return
    }
    if (!this.isShown(startIdeaId)) {
      this.messages.show({
        text: 'The Ideas were not merged. Your Merge is kept.'
      })
      return
    }
    const refusal: MergeRefusal =
      current === null
        ? {kind: 'failed'}
        : await this.findRefusal(originals, current)
    if (this.isShown(startIdeaId)) this.refusal.set(refusal)
  }

  private async findRefusal(
    originals: Idea[],
    current: Idea[]
  ): Promise<MergeRefusal> {
    const findCurrent = (ideaId: string): Idea | undefined =>
      current.find((idea) => idea.id === ideaId && isMergeableIdea(idea))
    const lost = originals.filter(({id}) => findCurrent(id) === undefined)
    const changed = originals.flatMap((shown) => {
      const now = findCurrent(shown.id)
      return now === undefined || now.version === shown.version
        ? []
        : [{title: now.title, ...this.changes.describe(shown, now)}]
    })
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
