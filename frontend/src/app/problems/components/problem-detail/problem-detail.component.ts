import {Component, computed, effect, inject, input, signal} from '@angular/core'
import {form, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatDialog, MatDialogConfig} from '@angular/material/dialog'
import {Router, RouterLink} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import type {ProblemWithLinkedIdeas} from '@alexandria/common/problem-with-linked-ideas-schema'
import {firstValueFrom} from 'rxjs'
import {ConfirmDialogComponent} from '../../../shared/components/confirm-dialog/confirm-dialog.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {ConfirmDialogData} from '../../../shared/models/confirm-dialog-data'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProblemsService} from '../../../shared/services/problems.service'
import {buildProblemTitleTakenError} from '../../validation/build-problem-title-taken-error'
import {validateProblemTitle} from '../../validation/validate-problem-title'
import {ProblemStatementFormComponent} from '../problem-statement-form/problem-statement-form.component'

type SaveResult = 'saved' | 'title-taken' | 'not-saved'

@Component({
  selector: 'alx-problem-detail',
  imports: [
    FormRoot,
    MatButton,
    PageFocusDirective,
    ProblemStatementFormComponent,
    RouterLink,
    TitleFieldComponent
  ],
  templateUrl: './problem-detail.component.html',
  styleUrl: './problem-detail.component.scss'
})
export class ProblemDetailComponent {
  private readonly problemsService = inject(ProblemsService)
  private readonly dialog = inject(MatDialog)
  private readonly router = inject(Router)
  readonly problemId = input.required<string>()
  protected readonly problem = signal<ProblemWithLinkedIdeas | null>(null)
  protected readonly loadFailed = signal(false)
  protected readonly saveFailed = signal(false)
  protected readonly changedElsewhere = signal(false)
  protected readonly linkedElsewhere = signal(false)
  private latestLoadNumber = 0
  private readonly savedTitle = computed(() => this.problem()?.title ?? '')

  protected readonly titleForm = form(
    signal({title: ''}),
    (rename) => {
      validateProblemTitle(rename.title)
    },
    {
      submission: {
        action: async (rename) => {
          const title = rename.title().value().trim()
          const result = await this.save((problem) =>
            this.problemsService.rename(problem, title)
          )
          return result === 'title-taken'
            ? buildProblemTitleTakenError(rename.title)
            : undefined
        }
      }
    }
  )

  constructor() {
    effect(() => {
      void this.reload(this.problemId())
    })
    effect(() => {
      this.titleForm().reset({title: this.savedTitle()})
    })
  }

  // Loads can answer out of order, so only the newest one may set the Problem.
  protected async reload(problemId = this.problemId()): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.changedElsewhere.set(false)
    this.linkedElsewhere.set(false)
    try {
      const problem = await this.problemsService.get(problemId)
      if (loadNumber !== this.latestLoadNumber) return
      this.problem.set(problem)
      this.loadFailed.set(false)
    } catch {
      if (loadNumber === this.latestLoadNumber) this.loadFailed.set(true)
    }
  }

  protected readonly rewrite = async (statement: string): Promise<boolean> =>
    (await this.save((problem) =>
      this.problemsService.rewrite(problem, statement)
    )) === 'saved'

  protected async delete(problem: ProblemWithLinkedIdeas): Promise<void> {
    const config = new MatDialogConfig<ConfirmDialogData>()
    config.data = {
      title: 'Delete this Problem?',
      message: `“${problem.title}” will be removed from the collection.`,
      confirmLabel: 'Delete'
    }
    const confirmed: unknown = await firstValueFrom(
      this.dialog.open(ConfirmDialogComponent, config).afterClosed()
    )
    if (confirmed !== true) return
    try {
      if ((await this.problemsService.delete(problem.id)) === 'still-linked') {
        this.linkedElsewhere.set(true)
        return
      }
      await this.router.navigateByUrl('/problems')
    } catch {
      this.saveFailed.set(true)
    }
  }

  private async save(
    write: (
      problem: Problem
    ) => Promise<WriteOutcome<Problem> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    const problem = this.problem()
    if (problem === null) return 'not-saved'
    this.saveFailed.set(false)
    try {
      const outcome = await write(problem)
      if (outcome.status === 'title-taken') return 'title-taken'
      if (outcome.status === 'conflict') {
        this.changedElsewhere.set(true)
        return 'not-saved'
      }
      this.problem.set({...problem, ...outcome.value})
      return 'saved'
    } catch {
      this.saveFailed.set(true)
      return 'not-saved'
    }
  }
}
