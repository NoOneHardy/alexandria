import {Component, effect, inject, signal} from '@angular/core'
import {debounce, form, FormField} from '@angular/forms/signals'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {RouterLink} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import {ProblemsService} from '../../../shared/services/problems.service'
import {ProblemStatementFormComponent} from '../problem-statement-form/problem-statement-form.component'

@Component({
  selector: 'alx-problem-list',
  imports: [
    FormField,
    MatFormField,
    MatInput,
    MatLabel,
    ProblemStatementFormComponent,
    RouterLink
  ],
  templateUrl: './problem-list.component.html',
  styleUrl: './problem-list.component.scss'
})
export class ProblemListComponent {
  private readonly problemsService = inject(ProblemsService)
  protected readonly problems = signal<Problem[]>([])
  protected readonly loadFailed = signal(false)
  protected readonly createFailed = signal(false)
  protected readonly search = form(signal(''), (search) => {
    debounce(search, 200)
  })

  constructor() {
    effect(() => {
      void this.loadProblems(this.search().value())
    })
  }

  protected readonly create = async (statement: string): Promise<boolean> => {
    this.createFailed.set(false)
    try {
      await this.problemsService.create({statement})
    } catch {
      this.createFailed.set(true)
      return false
    }
    await this.loadProblems(this.search().value())
    return true
  }

  private async loadProblems(search: string): Promise<void> {
    try {
      this.problems.set(await this.problemsService.list(search))
      this.loadFailed.set(false)
    } catch {
      this.loadFailed.set(true)
    }
  }
}
