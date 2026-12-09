import {Component, computed, effect, inject, input, signal} from '@angular/core'
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {MatButton} from '@angular/material/button'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatOption, MatSelect} from '@angular/material/select'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProblemsService} from '../../../shared/services/problems.service'
import {IDEA_TYPE_LABELS} from '../../models/idea-type-labels'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import {IdeasService} from '../../services/ideas.service'

@Component({
  selector: 'alx-idea-detail',
  imports: [
    MatButton,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    ReactiveFormsModule,
    RouterLink,
    StageLabelPipe
  ],
  templateUrl: './idea-detail.component.html'
})
export class IdeaDetailComponent {
  private readonly ideas = inject(IdeasService)
  private readonly problemsService = inject(ProblemsService)
  readonly ideaId = input.required<string>()
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly idea = signal<Idea | null>(null)
  protected readonly loadFailed = signal(false)
  protected readonly saveFailed = signal(false)
  protected readonly changedElsewhere = signal(false)
  private readonly allProblems = signal<Problem[]>([])
  protected readonly unlinkedProblems = computed(() => {
    const linkedIds = new Set(this.idea()?.problems.map(({id}) => id))
    return this.allProblems().filter(({id}) => !linkedIds.has(id))
  })
  protected readonly linkForm = new FormGroup({
    problemId: new FormControl<string | null>(null, (control) =>
      Validators.required(control)
    )
  })

  constructor() {
    effect(() => {
      void this.reload(this.ideaId())
    })
  }

  protected async reload(ideaId = this.ideaId()): Promise<void> {
    this.changedElsewhere.set(false)
    this.saveFailed.set(false)
    try {
      const [idea, problems] = await Promise.all([
        this.ideas.get(ideaId),
        this.problemsService.list()
      ])
      this.idea.set(idea)
      this.allProblems.set(problems)
      this.loadFailed.set(false)
    } catch {
      this.loadFailed.set(true)
    }
  }

  protected async link(idea: Idea): Promise<void> {
    const {problemId} = this.linkForm.getRawValue()
    if (problemId === null) {
      this.linkForm.markAllAsTouched()
      return
    }
    await this.save(() => this.ideas.linkProblem(idea, problemId))
    this.linkForm.reset()
  }

  protected async unlink(idea: Idea, problemId: string): Promise<void> {
    await this.save(() => this.ideas.unlinkProblem(idea, problemId))
  }

  private async save(write: () => Promise<WriteOutcome<Idea>>): Promise<void> {
    this.saveFailed.set(false)
    try {
      const outcome = await write()
      if (outcome.status === 'conflict') {
        this.changedElsewhere.set(true)
        return
      }
      this.idea.set(outcome.value)
    } catch {
      this.saveFailed.set(true)
    }
  }
}
