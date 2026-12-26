import {Dialog} from '@angular/cdk/dialog'
import {DOCUMENT, NgTemplateOutlet} from '@angular/common'
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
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
import {form, FormField} from '@angular/forms/signals'
import {Router, RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {firstValueFrom} from 'rxjs'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {IdeaRow} from '../../../shared/models/idea-row'
import type {SaveRefusal} from '../../../shared/models/save-refusal'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {IdeaListViewService} from '../../../shared/services/idea-list-view.service'
import {DraftService} from '../../../shared/services/draft.service'
import {FormsService} from '../../../shared/services/forms.service'
import {SessionService} from '../../../shared/services/session.service'
import type {Message} from '../../../shared/models/message'
import {VersionedWriteService} from '../../../shared/services/versioned-write.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {MessageService} from '../../../shared/services/message.service'
import {ProblemsService} from '../../../shared/services/problems.service'
import {createSimilarProblemsFinder} from '../../../shared/services/create-similar-problems-finder'
import {ScreenSizeService} from '../../../shared/services/screen-size.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {SuggestedProblemTitleService} from '../../../shared/services/suggested-problem-title.service'
import {watchAddedProblems} from '../../../shared/services/watch-added-problems'
import type {ProblemGroup} from '../../models/problem-group'
import type {GroupOfProblems} from '../../models/group-of-problems'
import type {DeletionOutcome} from '../../models/deletion-outcome'
import type {ProblemDeletion} from '../../models/problem-deletion'
import type {TakenTitle} from '../../models/taken-title'
import type {ProblemStreet} from '../../../shared/models/problem-street'
import {SearchProblemStreetsPipe} from '../../pipes/search-problem-streets.pipe'
import {describeProblemChange} from '../../services/describe-problem-change'
import {ProblemStreetsService} from '../../../shared/services/problem-streets.service'
import {IdeaCountPipe} from '../../../shared/pipes/idea-count.pipe'
import {DELETE_PROBLEM_TITLE_ID} from '../delete-problem/delete-problem-title-id'
import {DeleteProblemComponent} from '../delete-problem/delete-problem.component'
import {ProblemDetailComponent} from '../problem-detail/problem-detail.component'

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
    IconComponent,
    IdeaBuildingPipe,
    IdeaCountPipe,
    NgTemplateOutlet,
    PageFocusDirective,
    ProblemDetailComponent,
    RouterLink
  ],
  providers: [FormsService, SearchProblemStreetsPipe],
  templateUrl: './problem-list.component.html',
  styleUrl: './problem-list.component.scss'
})
export class ProblemListComponent {
  private readonly problemsService = inject(ProblemsService)
  private readonly ideas = inject(IdeasService)
  private readonly versionedWrite = inject(VersionedWriteService)
  private readonly problemStreets = inject(ProblemStreetsService)
  private readonly searchProblemStreets = inject(SearchProblemStreetsPipe)
  private readonly dialog = inject(Dialog)
  private readonly ideaListView = inject(IdeaListViewService)
  private readonly messages = inject(MessageService)
  private readonly forms = inject(FormsService)
  private readonly drafts = inject(DraftService)
  private readonly session = inject(SessionService)
  private readonly sheets = inject(SheetService)
  private readonly suggestedTitle = inject(SuggestedProblemTitleService)
  private readonly router = inject(Router)
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  private readonly destroyRef = inject(DestroyRef)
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
  /** What to look at when the search finds nothing. */
  protected readonly similarProblems = computed(() =>
    createSimilarProblemsFinder(
      (this.streets() ?? []).map(({problem}) => problem)
    )({title: this.searchText(), statement: ''}).map(({entry}) => entry)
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
  /** The Title the backend refused last: it stays refused, also when the Problem that has it isn't loaded here. */
  protected readonly takenTitle = signal<TakenTitle | null>(null)
  protected readonly otherProblems = computed(() =>
    (this.streets() ?? [])
      .map(({problem}) => problem)
      .filter(({id}) => id !== this.shownProblemId())
  )
  protected readonly justAddedId = signal<string | null>(null)
  protected readonly justLinkedId = signal<string | null>(null)
  private offeredUndo: {problemId: string; message: Message} | null = null
  protected readonly buildingsInARow = BUILDINGS_IN_A_ROW
  private readonly detail = viewChild(ProblemDetailComponent)
  private readonly searchField =
    viewChild<ElementRef<HTMLInputElement>>('searchField')
  private titleFocusPending = false
  constructor() {
    void this.loadStreets()
    this.showCapturedIdeas()
    watchAddedProblems(({problem, withIdea}) => {
      if (withIdea) void this.loadStreets()
      else this.showAddedProblem(problem)
    })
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
      const focusFollows = this.titleFocusPending
      this.titleFocusPending = false
      afterNextRender(
        () => {
          if (focusFollows || this.isFocusLostOnProblem()) {
            this.detail()?.focusTitle()
          }
        },
        {injector: this.injector}
      )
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

  /** Opens the form for a new Problem, with the Title someone searched for. */
  protected startAdding(title = ''): void {
    this.suggestedTitle.suggest(title)
    void this.sheets.open('add-problem')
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

  // What led to the Problem is gone, such as a message or the form over this
  // page. The page that a first load or the browser's Back shows keeps it.
  private isFocusLostOnProblem(): boolean {
    const navigation = this.router.lastSuccessfulNavigation()
    return (
      this.problemId() !== undefined &&
      navigation?.previousNavigation != null &&
      navigation.trigger === 'imperative' &&
      this.document.activeElement === this.document.body
    )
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
      this.takenTitle.set({title, holderId: outcome.holderId})
      // The way to the other Problem needs it in the list.
      void this.loadStreets()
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
    const shown = this.shownStreet()
    if (shown === undefined) return
    const {problem} = shown
    this.pinShownProblem()
    const street = computed(() => this.findStreet(problem.id) ?? shown)
    const deletion: ProblemDeletion = {
      street,
      deleteProblem: async () => {
        const outcome = await this.deleteProblem(problem)
        if (outcome === 'deleted') dialog.close()
        // Whoever closed the dialog in the meantime reads the result here.
        else if (dialogClosed) {
          this.messages.show({text: `“${problem.title}” was not deleted`})
        }
        return outcome
      },
      loadLinkedIdeas: async () => {
        await this.loadStreets()
        return !this.loadFailed()
      }
    }
    let dialogClosed = false
    const dialog = this.dialog.open<'review'>(DeleteProblemComponent, {
      data: deletion,
      panelClass: ['alx-dialog', 'alx-dialog-problem'],
      ariaLabelledBy: DELETE_PROBLEM_TITLE_ID,
      restoreFocus: returnFocusTo
    })
    const result = await firstValueFrom(dialog.closed)
    dialogClosed = true
    if (result === 'review') await this.reviewLinkedIdeas(street())
  }

  private async deleteProblem(problem: Problem): Promise<DeletionOutcome> {
    try {
      if ((await this.problemsService.delete(problem.id)) === 'still-linked') {
        await this.loadStreets()
        return this.loadFailed() ? 'still-linked-not-loaded' : 'still-linked'
      }
    } catch {
      return 'failed'
    }
    if (this.pinnedProblemId() === problem.id) this.pinnedProblemId.set(null)
    this.streets.update(
      (streets) =>
        streets?.filter((other) => other.problem.id !== problem.id) ?? null
    )
    // A load from before would bring the deleted Problem back.
    void this.loadStreets()
    void this.leaveDeletedProblem(problem)
    return 'deleted'
  }

  private async leaveDeletedProblem({id, title}: Problem): Promise<void> {
    // Whoever closed the dialog may have gone to another page since.
    if (!this.destroyRef.destroyed && this.problemId() === id) {
      await this.router.navigateByUrl('/problems')
    }
    this.messages.show({text: `“${title}” is deleted`, stays: true})
  }

  private async reviewLinkedIdeas({
    problem,
    ideas,
    mergedOriginals
  }: ProblemStreet): Promise<void> {
    const [idea, ...others] = [...ideas, ...mergedOriginals]
    if (idea === undefined) return
    if (others.length === 0) {
      // The row with its Problems is where it is unlinked.
      await this.router.navigate(['/ideas', idea.id], {
        queryParams: {problem: problem.id},
        fragment: 'problems' satisfies IdeaRow
      })
      return
    }
    this.ideaListView.showIdeasOfProblem(problem.id)
    await this.router.navigateByUrl('/ideas')
  }

  // For another Problem: nothing of the one before may stay, nor may Undo change
  // what is out of view.
  private startOverFor(problemId: string | undefined): void {
    this.takenTitle.set(null)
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
        this.detail()?.reopenForm(formKey)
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
    this.forms.clearRefusal()
    try {
      const outcome = await write()
      if (!isConflict(outcome)) return outcome
      if (this.isShown(problem)) reportConflict(formKey)
    } catch (error) {
      if (this.versionedWrite.failedForGoneRecord(error)) {
        await this.showWhatIsGone(problem, () => {
          reportConflict(formKey)
        })
        return null
      }
      this.keepFormIfLoggedOut(formKey)
      if (this.isShown(problem)) {
        this.forms.showRefusal({kind: 'failed', formKey, retry})
      }
    }
    return null
  }

  // Either the Problem or the Idea to link to it was deleted meanwhile.
  private async showWhatIsGone(
    problem: Problem,
    reportIdeaGone: () => void
  ): Promise<void> {
    if (!this.isShown(problem)) return
    await this.loadStreets()
    if (this.findStreet(problem.id) !== undefined) {
      if (this.isShown(problem)) reportIdeaGone()
    } else if (this.problemId() !== problem.id) {
      // At an address of its own, the page says so.
      this.messages.show({text: `“${problem.title}” is gone`})
    }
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
    return !this.destroyRef.destroyed && this.shownStreet()?.problem.id === id
  }

  private replaceProblem(saved: Problem): void {
    this.streets.update(
      (streets) =>
        streets?.map((street) =>
          street.problem.id === saved.id ? {...street, problem: saved} : street
        ) ?? null
    )
  }

  // One captured over this page may stand on the shown street.
  private showCapturedIdeas(): void {
    let knownId = this.ideas.lastCapturedId()
    effect(() => {
      const capturedId = this.ideas.lastCapturedId()
      if (capturedId === null || capturedId === knownId) return
      knownId = capturedId
      untracked(() => {
        this.justLinkedId.set(capturedId)
        void this.loadStreets()
      })
    })
  }

  // It was added over this page, and is then the one shown.
  private showAddedProblem(added: Problem): void {
    // While the Problems are not loaded, the reload that follows brings it.
    this.streets.update(
      (streets) =>
        streets && [
          ...streets,
          {problem: added, ideas: [], needs: new Map(), mergedOriginals: []}
        ]
    )
    this.pinnedProblemId.set(added.id)
    this.justAddedId.set(added.id)
    if (!this.listedStreets().some(({problem}) => problem.id === added.id)) {
      this.search().value.set('')
    }
    void this.loadStreets()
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
