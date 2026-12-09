import {Component, inject, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {MatButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {RouterLink} from '@angular/router'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import type {Problem} from '@alexandria/common/problem-schema'
import {debounceTime} from 'rxjs'
import {ProblemsService} from '../../../shared/services/problems.service'

@Component({
  selector: 'alx-problem-list',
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
  templateUrl: './problem-list.component.html'
})
export class ProblemListComponent {
  private readonly problemsService = inject(ProblemsService)
  protected readonly statementLimit = PROBLEM_STATEMENT_MAX_LENGTH
  protected readonly problems = signal<Problem[]>([])
  protected readonly loadFailed = signal(false)
  protected readonly createFailed = signal(false)
  protected readonly search = new FormControl('', {nonNullable: true})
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
    void this.loadProblems()
    this.search.valueChanges
      .pipe(debounceTime(200), takeUntilDestroyed())
      .subscribe(() => void this.loadProblems())
  }

  protected async create(): Promise<void> {
    this.createFailed.set(false)
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }
    try {
      await this.problemsService.create({
        statement: this.form.controls.statement.value.trim()
      })
      this.form.reset()
      await this.loadProblems()
    } catch {
      this.createFailed.set(true)
    }
  }

  private async loadProblems(): Promise<void> {
    try {
      this.problems.set(await this.problemsService.list(this.search.value))
      this.loadFailed.set(false)
    } catch {
      this.loadFailed.set(true)
    }
  }
}
