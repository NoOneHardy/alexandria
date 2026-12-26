import {computed, inject, Injectable, signal} from '@angular/core'
import {form} from '@angular/forms/signals'
import type {ChosenProblem} from '@alexandria/common/chosen-problem-schema'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {WrittenProblem} from '@alexandria/common/written-problem-schema'
import type {LinkableProblem} from '../../shared/models/linkable-problem'
import {createTakenTitles} from '../../shared/services/create-taken-titles'
import {watchTitle} from '../../shared/services/watch-title'
import {PROBLEM_TITLE_TAKEN_MESSAGE} from '../../shared/validation/problem-title-taken-message'
import {validateProblemStatement} from '../../shared/validation/validate-problem-statement'
import {validateProblemTitle} from '../../shared/validation/validate-problem-title'
import {validateTitleNotTaken} from '../../shared/validation/validate-title-not-taken'
import {CaptureDraftService} from './capture-draft.service'
import {ExistingProblemsService} from './existing-problems.service'
import {NewProblemsAddingService} from './new-problems-adding.service'

/**
 * The new Problem being written in one capture form, one at a time. It outlives
 * its two fields, which leave when "Add more" is closed. Each form provides its
 * own.
 */
@Injectable()
export class NewProblemService {
  private readonly drafts = inject(CaptureDraftService)
  private readonly existing = inject(ExistingProblemsService)
  private readonly additions = inject(NewProblemsAddingService)
  private readonly written = signal<CreateProblem>({title: '', statement: ''})
  private readonly writableOpened = signal(false)
  /** Whether its two fields take the place of the search. */
  readonly opened = this.writableOpened.asReadonly()
  private readonly writableUnfinished = signal<CreateProblem | null>(null)
  /** The one someone went back from, which stays while another is changed. */
  readonly unfinished = this.writableUnfinished.asReadonly()
  private readonly writableChangedId = signal<string | null>(null)
  /** The place in the form of the new Problem being changed. */
  readonly changedId = this.writableChangedId.asReadonly()
  private readonly writableDecisionMissing = signal(false)
  /** Whether capturing waits for "Continue" or "Discard". */
  readonly decisionMissing = this.writableDecisionMissing.asReadonly()
  private readonly takenTitles = createTakenTitles(() => [
    ...this.existing
      .problems()
      .filter((problem) => !this.additions.isFromLostTry(problem)),
    ...this.drafts.newProblems().filter(({id}) => id !== this.changedId())
  ])
  readonly form = form(this.written, (problem) => {
    validateProblemTitle(problem.title)
    validateTitleNotTaken(
      problem.title,
      (title) => this.takenTitles.findHolderId(title) !== null,
      PROBLEM_TITLE_TAKEN_MESSAGE
    )
    validateProblemStatement(problem.statement)
  })
  readonly text = this.written.asReadonly()
  readonly titleTaken = computed(
    () => this.takenTitles.findHolderId(this.written().title) !== null
  )
  /** The Problem that has the Title, if the Idea can be linked to it instead. */
  readonly titleHolder = computed(() => {
    const holderId = this.takenTitles.findHolderId(this.written().title)
    return this.existing.problems().find(({id}) => id === holderId) ?? null
  })
  private readonly blank = computed(() => {
    const {title, statement} = this.written()
    return title.trim() === '' && statement.trim() === ''
  })
  /** Whether it has to be finished before the Idea can be captured. */
  readonly needsFinishing = computed(
    () =>
      this.unfinished() !== null ||
      (this.opened() && !this.blank() && this.form().invalid())
  )

  constructor() {
    watchTitle(this.form.title, {
      settle: this.takenTitles.settle,
      isTaken: () => this.opened() && this.titleTaken(),
      takenMessage: PROBLEM_TITLE_TAKEN_MESSAGE
    })
  }

  /** Starts with a Title searched for in vain, and with the statement of the unfinished one. */
  write(title: string): void {
    this.open({title, statement: this.unfinished()?.statement ?? ''}, null)
    this.discardUnfinished()
  }

  change({id, title, statement}: ChosenProblem): void {
    this.open({title, statement}, id)
  }

  continue(): void {
    const unfinished = this.unfinished()
    if (unfinished === null) return
    this.open(unfinished, null)
    this.discardUnfinished()
  }

  /** Goes back from it. What was written of a new one stays unfinished. */
  leave(): void {
    if (this.changedId() === null && !this.blank()) {
      this.writableUnfinished.set(this.written())
    }
    this.close()
  }

  discardUnfinished(): void {
    this.writableUnfinished.set(null)
    this.writableDecisionMissing.set(false)
  }

  /** Links an existing Problem in the place of the one being written. */
  linkInstead(problem: LinkableProblem): void {
    const changedId = this.changedId()
    if (changedId === null) this.drafts.linkProblem(problem)
    else this.drafts.replaceProblem(changedId, {...problem, status: 'existing'})
    this.close()
  }

  settleTitle(): void {
    this.takenTitles.settle(this.written().title)
  }

  /** Links it as a new Problem, unless its text has errors, which then show. */
  keep(): boolean {
    this.settleTitle()
    this.form().markAsTouched()
    if (this.form().invalid()) return false
    const {title, statement} = this.written()
    this.drafts.keepNewProblem(
      {title: title.trim(), statement: statement.trim()},
      this.changedId()
    )
    this.close()
    return true
  }

  /** The same before the Idea is captured, which waits when this returns false. */
  finish(): boolean {
    if (this.opened()) {
      if (this.blank()) this.close()
      else if (!this.keep()) return false
    }
    const finished = this.unfinished() === null
    this.writableDecisionMissing.set(!finished)
    return finished
  }

  /** Opens it again because the server knows another Problem with its Title. */
  refuseTitle(refused: ChosenProblem, holderId: string): void {
    this.change(refused)
    this.takenTitles.rememberRefusal(refused.title, holderId)
    this.form.title().markAsTouched()
    // The other one was added meanwhile.
    void this.existing.load()
  }

  /** For the way back after logging in. */
  read(): WrittenProblem | null {
    if (!this.opened()) return null
    return {...this.written(), changedId: this.changedId()}
  }

  takeUp(
    written: WrittenProblem | null,
    unfinished: CreateProblem | null
  ): void {
    if (written !== null) {
      const {title, statement, changedId} = written
      this.open({title, statement}, changedId)
    }
    this.writableUnfinished.set(unfinished)
  }

  private close(): void {
    this.open({title: '', statement: ''}, null)
    this.writableOpened.set(false)
  }

  private open(text: CreateProblem, changedId: string | null): void {
    this.form().reset(text)
    this.writableChangedId.set(changedId)
    this.writableOpened.set(true)
  }
}
