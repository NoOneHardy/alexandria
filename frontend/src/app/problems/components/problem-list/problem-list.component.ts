import {BreakpointObserver} from '@angular/cdk/layout'
import {DOCUMENT, NgTemplateOutlet} from '@angular/common'
import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {Router, RouterLink} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import {map} from 'rxjs'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {SaveResult} from '../../../shared/models/save-result'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {ConfirmationService} from '../../../shared/services/confirmation.service'
import {MessageService} from '../../../shared/services/message.service'
import {ProblemsService} from '../../../shared/services/problems.service'
import type {ProblemGroup} from '../../models/problem-group'
import type {GroupOfProblems} from '../../models/group-of-problems'
import type {ProblemNotice} from '../../models/problem-notice'
import type {ProblemStreet} from '../../models/problem-street'
import {SearchProblemStreetsPipe} from '../../pipes/search-problem-streets.pipe'
import {ProblemStreetsService} from '../../services/problem-streets.service'
import {IdeaCountPipe} from '../../pipes/idea-count.pipe'
import {buildProblemTitleTakenError} from '../../validation/build-problem-title-taken-error'
import {validateProblemStatement} from '../../validation/validate-problem-statement'
import {validateProblemTitle} from '../../validation/validate-problem-title'
import {ProblemDetailComponent} from '../problem-detail/problem-detail.component'
import {ProblemStatementFieldComponent} from '../problem-statement-field/problem-statement-field.component'

const EMPTY_DRAFT = {title: '', statement: ''}
const PHONE_QUERY = '(width <= 760px)'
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
    IdeaBuildingPipe,
    IdeaCountPipe,
    MatButton,
    MatFormField,
    MatInput,
    MatLabel,
    NgTemplateOutlet,
    PageFocusDirective,
    ProblemDetailComponent,
    ProblemStatementFieldComponent,
    RouterLink,
    TitleFieldComponent
  ],
  providers: [SearchProblemStreetsPipe],
  templateUrl: './problem-list.component.html',
  styleUrl: './problem-list.component.scss'
})
export class ProblemListComponent {
  private readonly problemsService = inject(ProblemsService)
  private readonly problemStreets = inject(ProblemStreetsService)
  private readonly searchProblemStreets = inject(SearchProblemStreetsPipe)
  private readonly confirmations = inject(ConfirmationService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  private readonly breakpoints = inject(BreakpointObserver)
  /** The Problem the address names. Without it, the desktop shows the first of the list. */
  readonly problemId = input<string>()
  protected readonly onPhone = toSignal(
    this.breakpoints.observe(PHONE_QUERY).pipe(map(({matches}) => matches)),
    {initialValue: this.breakpoints.isMatched(PHONE_QUERY)}
  )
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
  protected readonly notice = signal<ProblemNotice | null>(null)
  protected readonly adding = signal(false)
  protected readonly createFailed = signal(false)
  protected readonly buildingsInARow = BUILDINGS_IN_A_ROW
  private readonly detail = viewChild(ProblemDetailComponent)
  private readonly addButton = viewChild('addButton', {read: MatButton})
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
      this.shownProblemId()
      this.notice.set(null)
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
      if (loadNumber === this.latestLoadNumber) this.streets.set(streets)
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

  protected focusListRow(problemId: string): void {
    this.document.getElementById(buildRowId(problemId))?.focus()
  }

  protected readonly buildRowId = buildRowId

  protected readonly rename = async (title: string): Promise<SaveResult> =>
    this.save((problem) => this.problemsService.rename(problem, title))

  protected readonly rewrite = async (statement: string): Promise<boolean> =>
    (await this.save((problem) =>
      this.problemsService.rewrite(problem, statement)
    )) === 'saved'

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
      message:
        'It is removed from the collection for good. This can’t be undone.',
      confirmLabel: 'Delete for good',
      cancelLabel: 'Keep it',
      deletes: true,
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

  // The answer only applies while its Problem is still shown.
  private async save(
    write: (
      problem: Problem
    ) => Promise<WriteOutcome<Problem> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    const problem = this.shownStreet()?.problem
    if (problem === undefined) return 'not-saved'
    this.pinShownProblem()
    this.notice.set(null)
    try {
      const outcome = await write(problem)
      if (!this.isShown(problem)) return 'not-saved'
      if (outcome.status === 'title-taken') return 'title-taken'
      if (outcome.status === 'conflict') {
        this.notice.set('changed-elsewhere')
        return 'not-saved'
      }
      this.replaceProblem(outcome.value)
    } catch {
      if (this.isShown(problem)) this.notice.set('not-saved')
      return 'not-saved'
    }
    // The list is ordered by Title, which the reload brings up to date.
    void this.loadStreets()
    return 'saved'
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
    afterNextRender(() => this.addButton()?.focus(), {injector: this.injector})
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

function buildRowId(problemId: string): string {
  return `problem-row-${problemId}`
}
