import {DOCUMENT, NgTemplateOutlet} from '@angular/common'
import {
  afterNextRender,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {Router, RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {SaveRefusal} from '../../../shared/models/save-refusal'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {ConfirmationService} from '../../../shared/services/confirmation.service'
import {DraftService} from '../../../shared/services/draft.service'
import {FormsService} from '../../../shared/services/forms.service'
import {SessionService} from '../../../shared/services/session.service'
import type {Message} from '../../../shared/models/message'
import {IdeasService} from '../../../shared/services/ideas.service'
import {MORE_BUTTON_ID} from '../problem-detail/more-button-id'
import {MessageService} from '../../../shared/services/message.service'
import {ProblemsService} from '../../../shared/services/problems.service'
import {ScreenSizeService} from '../../../shared/services/screen-size.service'
import type {ProblemGroup} from '../../models/problem-group'
import type {GroupOfProblems} from '../../models/group-of-problems'
import type {ProblemNotice} from '../../models/problem-notice'
import type {ProblemStreet} from '../../models/problem-street'
import {SearchProblemStreetsPipe} from '../../pipes/search-problem-streets.pipe'
import {describeProblemChange} from '../../services/describe-problem-change'
import {ProblemStreetsService} from '../../services/problem-streets.service'
import {IdeaCountPipe} from '../../pipes/idea-count.pipe'
import {buildProblemTitleTakenError} from '../../validation/build-problem-title-taken-error'
import {validateProblemStatement} from '../../validation/validate-problem-statement'
import {validateProblemTitle} from '../../validation/validate-problem-title'
import {ProblemDetailComponent} from '../problem-detail/problem-detail.component'
import {ProblemStatementFieldComponent} from '../problem-statement-field/problem-statement-field.component'

const EMPTY_DRAFT = {title: '', statement: ''}
const BUILDINGS_IN_A_ROW = 3

/**
 * The Problems as a list with one of them opened: beside the list on the
 * desktop, where the first one is shown until another is opened, and on a
 * page of its own on the phone.
 */
@Component({
  selector: 'alx-problem-list',
  imports: [
    BuildingComponent,
    FormField,
    FormRoot,
    IconComponent,
    IdeaBuildingPipe,
    IdeaCountPipe,
    NgTemplateOutlet,
    PageFocusDirective,
    ProblemDetailComponent,
    ProblemStatementFieldComponent,
    RouterLink,
    TitleFieldComponent
  ],
  providers: [FormsService, SearchProblemStreetsPipe],
  templateUrl: './problem-list.component.html',
  styleUrl: './problem-list.component.scss'
})
export class ProblemListComponent {
  private readonly problemsService = inject(ProblemsService)
  private readonly ideas = inject(IdeasService)
  private readonly problemStreets = inject(ProblemStreetsService)
  private readonly searchProblemStreets = inject(SearchProblemStreetsPipe)
  private readonly confirmations = inject(ConfirmationService)
  private readonly messages = inject(MessageService)
  private readonly forms = inject(FormsService)
  private readonly drafts = inject(DraftService)
  private readonly session = inject(SessionService)
  private readonly router = inject(Router)
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  /** The Problem the address names. Without it, the desktop shows the first of the list. */
  readonly problemId = input<string>()
  protected readonly onPhone = inject(ScreenSizeService).onPhone
  // Null until the first load has answered.
  protected readonly streets = signal<ProblemStreet[] | null>(null)
  protected readonly loadFailed = signal(false)
  private latestLoadNumber = 0
  protected readonly search = form(signal(''))
  protected readonly searchText = computed(() => this.search().value().trim())
  protected readonly group = signal<ProblemGroup>('all')
  private readonly matchingStreets = computed(() =>
    this.searchProblemStreets.transform(this.streets() ?? [], this.searchText())
  )
  protected readonly groups = computed((): GroupOfProblems[] => [
    {group: 'all', label: 'All Problems', streets: this.matchingStreets()},
    {
      group: 'no-ideas',
      label: 'No Ideas yet',
      streets: this.matchingStreets().filter(({ideas}) => ideas.length === 0)
    }
  ])
  protected readonly listedStreets = computed(
    () => this.groups().find(({group}) => group === this.group())?.streets ?? []
  )
  // How many Problems the search finds in "All Problems" while "No Ideas
  // yet" holds none of them.
  protected readonly matchCountOutsideGroup = computed(() =>
    this.searchText() !== '' && this.listedStreets().length === 0
      ? this.matchingStreets().length
      : 0
  )
  // A Problem someone opened or acted on stays shown when it leaves the list
  // or is no longer its first.
  private readonly pinnedProblemId = signal<string | null>(null)
  private readonly openedStreet = computed(() =>
    this.findStreet(this.problemId())
  )
  protected readonly problemGone = computed(
    () =>
      this.problemId() !== undefined &&
      this.streets() !== null &&
      this.openedStreet() === undefined
  )
  protected readonly shownStreet = computed(
    () =>
      this.openedStreet() ??
      this.findStreet(this.pinnedProblemId()) ??
      this.listedStreets().at(0)
  )
  private readonly shownProblemId = computed(
    () => this.shownStreet()?.problem.id
  )
  // The Title the backend refused although no Problem loaded here has it.
  private readonly unlistedTitleHolder = signal<Problem | null>(null)
  protected readonly otherProblems = computed(() => {
    const unlisted = this.unlistedTitleHolder()
    return [
      ...(this.streets() ?? []).map(({problem}) => problem),
      ...(unlisted === null ? [] : [unlisted])
    ].filter(({id}) => id !== this.shownProblemId())
  })
  protected readonly justLinkedId = signal<string | null>(null)
  private offeredUndo: {problemId: string; message: Message} | null = null
  protected readonly notice = signal<ProblemNotice | null>(null)
  protected readonly adding = signal(false)
  protected readonly createFailed = signal(false)
  protected readonly buildingsInARow = BUILDINGS_IN_A_ROW
  private readonly detail = viewChild(ProblemDetailComponent)
  private readonly addButton =
    viewChild<ElementRef<HTMLButtonElement>>('addButton')
  private readonly searchField =
    viewChild<ElementRef<HTMLInputElement>>('searchField')
  private titleFocusPending = false
  protected readonly createForm = form(
    signal(EMPTY_DRAFT),
    (draft) => {
      validateProblemTitle(draft.title)
      validateProblemStatement(draft.statement)
    },
    {
      submission: {
        action: async (draft) => {
          this.createFailed.set(false)
          const {title, statement} = draft().value()
          try {
            const outcome = await this.problemsService.create({
              title: title.trim(),
              statement: statement.trim()
            })
            if (outcome.status === 'title-taken') {
              return buildProblemTitleTakenError(draft.title)
            }
            this.showAddedProblem(outcome.value)
          } catch {
            this.createFailed.set(true)
            return undefined
          }
          await this.loadStreets()
          return undefined
        }
      }
    }
  )

  constructor() {
    void this.loadStreets()
    effect(() => {
      this.search().value()
      this.group()
      untracked(() => {
        this.followFilter()
      })
    })
    effect(() => {
      const problemId = this.shownProblemId()
      untracked(() => {
        this.startOverFor(problemId)
      })
    })
    this.forms.newVersionRequested.pipe(takeUntilDestroyed()).subscribe(() => {
      void this.loadNewVersion()
    })
    effect(() => {
      const problemId = this.problemId()
      if (problemId !== undefined) this.pinnedProblemId.set(problemId)
      if (!this.titleFocusPending) return
      this.titleFocusPending = false
      afterNextRender(() => this.detail()?.focusTitle(), {
        injector: this.injector
      })
    })
  }

  // Loads can answer out of order, so only the newest one may set the list.
  protected async loadStreets(): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.loadFailed.set(false)
    try {
      const streets = await this.problemStreets.list()
      if (loadNumber !== this.latestLoadNumber) return
      const isFirstLoad = this.streets() === null
      this.streets.set(streets)
      if (isFirstLoad) this.reopenInterruptedForm()
    } catch {
      if (loadNumber === this.latestLoadNumber) this.loadFailed.set(true)
    }
  }

  protected showGroup(group: ProblemGroup): void {
    this.group.set(group)
  }

  protected clearSearch(): void {
    this.search().value.set('')
    this.group.set('all')
  }

  protected startAdding(title = ''): void {
    if (!this.adding()) this.createForm().reset({title, statement: ''})
    this.createFailed.set(false)
    this.adding.set(true)
  }

  protected stopAdding(): void {
    this.adding.set(false)
    this.focusAddButton()
  }

  // Acting on the shown Problem opens it, so it stays even when it leaves the
  // list.
  protected pinShownProblem(): void {
    this.pinnedProblemId.set(this.shownStreet()?.problem.id ?? null)
  }

  // The focus follows a Problem opened from the list to its Title.
  protected focusTitleOnceOpened(problemId: string): void {
    if (problemId === this.problemId()) this.detail()?.focusTitle()
    else this.titleFocusPending = true
  }

  // A search may have left the opened Problem out of the list.
  protected focusListRow(problemId: string): void {
    const row = this.document.getElementById(buildRowId(problemId))
    const target = row ?? this.searchField()?.nativeElement
    target?.focus()
  }

  protected readonly buildRowId = buildRowId

  protected readonly rename = async (title: string): Promise<boolean> => {
    const problem = this.shownStreet()?.problem
    if (problem === undefined) return false
    if (title === problem.title) return true
    const outcome = await this.save(problem, () =>
      this.problemsService.rename(problem, title)
    )
    if (outcome === null) return false
    if (outcome.status === 'title-taken') {
      this.unlistedTitleHolder.set({...problem, id: outcome.holderId, title})
      return false
    }
    this.showWithUndo(outcome.value, 'Title changed', (renamed) =>
      this.problemsService.rename(renamed, problem.title)
    )
    return true
  }

  protected readonly rewrite = async (statement: string): Promise<boolean> => {
    const problem = this.shownStreet()?.problem
    if (problem === undefined) return false
    if (statement === problem.statement) return true
    const outcome = await this.save(problem, () =>
      this.problemsService.rewrite(problem, statement)
    )
    if (outcome?.status !== 'saved') return false
    this.showWithUndo(outcome.value, 'Statement rewritten', (rewritten) =>
      this.problemsService.rewrite(rewritten, problem.statement)
    )
    return true
  }

  protected readonly linkIdea = async (idea: Idea): Promise<boolean> => {
    const problem = this.shownStreet()?.problem
    if (problem === undefined) return false
    const linked = await this.saveIdea(problem, idea, () =>
      this.ideas.linkProblem(idea, problem.id)
    )
    if (linked === null) return false
    this.justLinkedId.set(linked.id)
    this.offerUndo(problem.id, `“${linked.title}” is linked`, async () => {
      const unlinked = await this.saveIdea(problem, linked, () =>
        this.ideas.unlinkProblem(linked, problem.id)
      )
      return unlinked !== null
    })
    return true
  }

  protected async delete(returnFocusTo: HTMLElement): Promise<void> {
    const street = this.shownStreet()
    if (street === undefined) return
    const {problem} = street
    this.pinShownProblem()
    if (street.ideas.length + street.mergedOriginals.length > 0) {
      this.notice.set('ideas-linked')
      return
    }
    this.notice.set(null)
    const confirmed = await this.confirmations.confirm({
      title: `Delete “${problem.title}”?`,
      message: 'No Idea is linked to it. This can’t be undone.',
      confirmLabel: 'Delete for good',
      cancelLabel: 'Cancel',
      deletes: true,
      panelClass: 'alx-dialog-problem',
      returnFocusTo
    })
    if (!confirmed) return
    try {
      const outcome = await this.problemsService.delete(problem.id)
      if (outcome === 'still-linked') {
        if (this.isShown(problem)) this.notice.set('linked-meanwhile')
        return
      }
    } catch {
      if (this.isShown(problem)) this.notice.set('not-saved')
      return
    }
    if (this.pinnedProblemId() === problem.id) this.pinnedProblemId.set(null)
    this.streets.update(
      (streets) =>
        streets?.filter((other) => other.problem.id !== problem.id) ?? null
    )
    // A load from before would bring the deleted Problem back.
    void this.loadStreets()
    if (this.problemId() === problem.id) {
      await this.router.navigateByUrl('/problems')
    }
  }

  protected async reloadShownProblem(): Promise<void> {
    this.notice.set(null)
    await this.loadStreets()
  }

  // For another Problem: nothing of the one before may stay, nor may Undo change
  // what is out of view.
  private startOverFor(problemId: string | undefined): void {
    this.notice.set(null)
    this.unlistedTitleHolder.set(null)
    this.justLinkedId.set(null)
    this.forms.startOverFor(problemId ?? '')
    const offered = this.offeredUndo
    if (offered === null || offered.problemId === problemId) return
    this.offeredUndo = null
    if (this.messages.message() === offered.message) this.messages.dismiss()
  }

  // The person comes back from logging in to the form whose save the end of
  // the session interrupted, so that one press saves what they wrote.
  private reopenInterruptedForm(): void {
    const formKey = this.drafts.readInterruptedForm()
    const problemId = formKey?.split(':').at(0)
    if (formKey === null || this.findStreet(problemId) === undefined) return
    this.drafts.forgetInterruptedForm()
    if (this.problemId() === undefined) {
      this.pinnedProblemId.set(problemId ?? null)
    }
    // The forms start over for the Problem first, now that one is shown.
    afterNextRender(
      () => {
        if (this.forms.ownsForm(formKey)) {
          this.forms.open(formKey, MORE_BUTTON_ID)
        }
      },
      {injector: this.injector}
    )
  }

  // After an Agent changed the Problem: the forms stay as they are, with what
  // was typed in them.
  private async loadNewVersion(): Promise<void> {
    const problemId = this.shownProblemId()
    const formKey = this.forms.refusal()?.formKey ?? null
    this.forms.clearRefusal()
    await this.loadStreets()
    if (this.loadFailed() || problemId !== this.shownProblemId()) return
    this.messages.show({text: 'The Problem is up to date'})
    this.focusFormOrTitleIfFocusIsLost(formKey)
  }

  // The button that was pressed is gone with what it stood in.
  private focusFormOrTitleIfFocusIsLost(formKey: string | null): void {
    afterNextRender(
      () => {
        if (this.document.activeElement === this.document.body) {
          this.detail()?.focusFormOrTitle(formKey)
        }
      },
      {injector: this.injector}
    )
  }

  // The Undo takes back the change of the Problem as it is by then, with the
  // version of whatever was saved in between.
  private showWithUndo(
    {id}: Problem,
    text: string,
    takeBack: (
      problem: Problem
    ) => Promise<WriteOutcome<Problem> | TitleTakenOutcome>
  ): void {
    this.offerUndo(id, text, async () => {
      const problem = this.findStreet(id)?.problem
      if (problem === undefined) return false
      const outcome = await this.save(problem, () => takeBack(problem))
      if (outcome?.status !== 'title-taken') return outcome !== null
      this.forms.showRefusal({
        kind: 'conflict',
        formKey: null,
        cause: 'Another Problem has this Title by now',
        changes: []
      })
      return false
    })
  }

  private offerUndo(
    problemId: string,
    text: string,
    undo: () => Promise<boolean>
  ): void {
    const runUndo = (): Promise<boolean> =>
      this.forms.sendFrom(null, undo, () => {
        void runUndo().then((undone) => {
          if (undone) this.messages.show({text: 'Undone'})
          this.focusFormOrTitleIfFocusIsLost(null)
        })
      })
    const message = {
      text,
      undo: {
        run: async () => {
          const undone = await runUndo()
          this.focusFormOrTitleIfFocusIsLost(null)
          return undone
        }
      }
    }
    this.offeredUndo = {problemId, message}
    this.messages.show(message)
  }

  // The Idea stands on the street, or has left it, once this resolves.
  private async saveIdea(
    problem: Problem,
    {title}: Idea,
    write: () => Promise<WriteOutcome<Idea>>
  ): Promise<Idea | null> {
    const outcome = await this.send(problem, write, (formKey) => {
      this.forms.showRefusal({
        kind: 'conflict',
        formKey,
        cause: `“${title}” was changed just now`,
        changes: []
      })
    })
    if (outcome === null) return null
    await this.loadStreets()
    return this.isShown(problem) ? outcome.value : null
  }

  private async save(
    problem: Problem,
    write: () => Promise<WriteOutcome<Problem> | TitleTakenOutcome>
  ): Promise<{status: 'saved'; value: Problem} | TitleTakenOutcome | null> {
    const outcome = await this.send(problem, write, (formKey) => {
      void this.showConflict(problem, formKey)
    })
    if (outcome?.status === 'saved') {
      this.replaceProblem(outcome.value)
      // The list is ordered by Title, which the reload brings up to date.
      void this.loadStreets()
    }
    return this.isShown(problem) ? outcome : null
  }

  // Null when nothing was saved, which is then said where the change was
  // started, as long as its Problem is still shown.
  private async send<Answer extends {status: string}>(
    problem: Problem,
    write: () => Promise<Answer | {status: 'conflict'}>,
    reportConflict: (formKey: string | null) => void
  ): Promise<Answer | null> {
    const formKey = this.forms.readSendingForm()
    const retry = this.forms.readSendingRetry()
    this.pinShownProblem()
    this.notice.set(null)
    this.forms.clearRefusal()
    try {
      const outcome = await write()
      if (!isConflict(outcome)) return outcome
      if (this.isShown(problem)) reportConflict(formKey)
    } catch {
      this.keepFormIfLoggedOut(formKey)
      if (this.isShown(problem)) {
        this.forms.showRefusal({kind: 'failed', formKey, retry})
      }
    }
    return null
  }

  // The login page is on its way: the form waits there for the person.
  private keepFormIfLoggedOut(formKey: string | null): void {
    if (formKey !== null && this.session.account() === null) {
      this.drafts.keepInterruptedForm(formKey)
    }
  }

  private async showConflict(
    shown: Problem,
    formKey: string | null
  ): Promise<void> {
    const refusal: SaveRefusal = {
      kind: 'conflict',
      formKey,
      cause: 'This Problem changed while you had it open',
      changes: []
    }
    this.forms.showRefusal(refusal)
    try {
      const problems = await this.problemsService.list()
      const changed = problems.find(({id}) => id === shown.id)
      // It may have been dealt with, or another one shown, meanwhile.
      if (this.forms.refusal() !== refusal || changed === undefined) return
      this.forms.showRefusal({
        ...refusal,
        cause: describeProblemChange(shown, changed)
      })
    } catch {
      // Without the new version, the refusal says only that there is one.
    }
  }

  private isShown({id}: Problem): boolean {
    return this.shownStreet()?.problem.id === id
  }

  private replaceProblem(saved: Problem): void {
    this.streets.update(
      (streets) =>
        streets?.map((street) =>
          street.problem.id === saved.id ? {...street, problem: saved} : street
        ) ?? null
    )
  }

  private showAddedProblem(added: Problem): void {
    // While the Problems are not loaded, the reload that follows brings it.
    this.streets.update(
      (streets) =>
        streets && [
          ...streets,
          {problem: added, ideas: [], mergedOriginals: []}
        ]
    )
    this.pinnedProblemId.set(added.id)
    this.adding.set(false)
    this.messages.show({text: `“${added.title}” was added`})
    this.focusAddButton()
  }

  private focusAddButton(): void {
    afterNextRender(() => this.addButton()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  // A Problem the search or the group no longer lists gives way to the first
  // one that is listed.
  private followFilter(): void {
    const listed = this.listedStreets()
    const isListed = (problemId: string | null | undefined): boolean =>
      listed.some(({problem}) => problem.id === problemId)
    if (!isListed(this.pinnedProblemId())) this.pinnedProblemId.set(null)
    if (
      this.problemId() !== undefined &&
      listed.length > 0 &&
      !isListed(this.problemId())
    ) {
      void this.router.navigateByUrl('/problems', {replaceUrl: true})
    }
  }

  private findStreet(
    problemId: string | null | undefined
  ): ProblemStreet | undefined {
    return this.streets()?.find(({problem}) => problem.id === problemId)
  }
}

function isConflict(outcome: {
  status: string
}): outcome is {status: 'conflict'} {
  return outcome.status === 'conflict'
}

function buildRowId(problemId: string): string {
  return `problem-row-${problemId}`
}
