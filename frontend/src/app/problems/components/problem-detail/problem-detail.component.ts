import {Component, effect, inject, input, signal} from '@angular/core'
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {MatButton} from '@angular/material/button'
import {MatDialog, MatDialogConfig} from '@angular/material/dialog'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {Router, RouterLink} from '@angular/router'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import type {ProblemWithLinkedIdeas} from '@alexandria/common/problem-with-linked-ideas-schema'
import {firstValueFrom} from 'rxjs'
import {ConfirmDialogComponent} from '../../../shared/components/confirm-dialog/confirm-dialog.component'
import type {ConfirmDialogData} from '../../../shared/models/confirm-dialog-data'
import {ProblemsService} from '../../../shared/services/problems.service'

@Component({
  selector: 'alx-problem-detail',
  imports: [
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './problem-detail.component.html'
})
export class ProblemDetailComponent {
  private readonly problemsService = inject(ProblemsService)
  private readonly dialog = inject(MatDialog)
  private readonly router = inject(Router)
  readonly problemId = input.required<string>()
  protected readonly statementLimit = PROBLEM_STATEMENT_MAX_LENGTH
  protected readonly problem = signal<ProblemWithLinkedIdeas | null>(null)
  protected readonly loadFailed = signal(false)
  protected readonly saveFailed = signal(false)
  protected readonly changedElsewhere = signal(false)
  protected readonly linkedElsewhere = signal(false)
  protected readonly form = new FormGroup({
    statement: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.pattern(/\S/),
        Validators.maxLength(this.statementLimit)
      ]
    })
  })

  constructor() {
    effect(() => {
      void this.reload(this.problemId())
    })
  }

  protected async reload(problemId = this.problemId()): Promise<void> {
    this.changedElsewhere.set(false)
    this.linkedElsewhere.set(false)
    try {
      const problem = await this.problemsService.get(problemId)
      this.problem.set(problem)
      this.form.reset({statement: problem.statement})
      this.loadFailed.set(false)
    } catch {
      this.loadFailed.set(true)
    }
  }

  protected async rewrite(problem: ProblemWithLinkedIdeas): Promise<void> {
    this.saveFailed.set(false)
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }
    try {
      const outcome = await this.problemsService.rewrite(
        problem,
        this.form.controls.statement.value.trim()
      )
      if (outcome.status === 'conflict') {
        this.changedElsewhere.set(true)
        return
      }
      this.problem.set({...problem, ...outcome.value})
      this.form.reset({statement: outcome.value.statement})
    } catch {
      this.saveFailed.set(true)
    }
  }

  protected async delete(problem: ProblemWithLinkedIdeas): Promise<void> {
    const config = new MatDialogConfig<ConfirmDialogData>()
    config.data = {
      title: 'Delete this Problem?',
      message: `“${problem.statement}” will be removed from the collection.`,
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
}
