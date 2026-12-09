import {Component, inject, signal, viewChild} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {FormControl, ReactiveFormsModule} from '@angular/forms'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {RouterLink} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import {debounceTime} from 'rxjs'
import {ProblemsService} from '../../../shared/services/problems.service'
import {ProblemStatementFormComponent} from '../problem-statement-form/problem-statement-form.component'

@Component({
  selector: 'alx-problem-list',
  imports: [
    MatFormField,
    MatInput,
    MatLabel,
    ProblemStatementFormComponent,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './problem-list.component.html',
  styleUrl: './problem-list.component.scss'
})
export class ProblemListComponent {
  private readonly problemsService = inject(ProblemsService)
  private readonly statementForm = viewChild.required(
    ProblemStatementFormComponent
  )
  protected readonly problems = signal<Problem[]>([])
  protected readonly loadFailed = signal(false)
  protected readonly createFailed = signal(false)
  protected readonly search = new FormControl('', {nonNullable: true})

  constructor() {
    void this.loadProblems()
    this.search.valueChanges
      .pipe(debounceTime(200), takeUntilDestroyed())
      .subscribe(() => void this.loadProblems())
  }

  protected async create(statement: string): Promise<void> {
    this.createFailed.set(false)
    try {
      await this.problemsService.create({statement})
      this.statementForm().reset()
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
