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
  viewChild
} from '@angular/core'
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {Clipboard} from '@angular/cdk/clipboard'
import {MatButton, MatIconButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel,
  MatSuffix
} from '@angular/material/form-field'
import {MatDialog, MatDialogConfig} from '@angular/material/dialog'
import {MatInput} from '@angular/material/input'
import {MatOption, MatSelect} from '@angular/material/select'
import {Router, RouterLink} from '@angular/router'
import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {GRADUATION_LINK_MAX_LENGTH} from '@alexandria/common/graduation-link-max-length'
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {Question} from '@alexandria/common/question-schema'
import {type Scale, scaleSchema} from '@alexandria/common/scale-schema'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import {firstValueFrom} from 'rxjs'
import {ConfirmDialogComponent} from '../../../shared/components/confirm-dialog/confirm-dialog.component'
import type {ConfirmDialogData} from '../../../shared/models/confirm-dialog-data'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProblemsService} from '../../../shared/services/problems.service'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {STAGE_REQUIREMENT_LABELS} from '../../models/stage-requirement-labels'
import {HasRefutedAssumptionPipe} from '../../pipes/has-refuted-assumption.pipe'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import type {TitleTakenOutcome} from '../../models/title-taken-outcome'
import {IdeasService} from '../../services/ideas.service'
import {CORE_STATEMENT_VALIDATORS} from '../../validators/core-statement-validators'
import {GRADUATION_LINK_VALIDATORS} from '../../validators/graduation-link-validators'
import {TITLE_VALIDATORS} from '../../validators/title-validators'
import {CoreStatementFieldComponent} from '../core-statement-field/core-statement-field.component'
import {IdeaAssumptionsComponent} from '../idea-assumptions/idea-assumptions.component'
import {IdeaContributionsComponent} from '../idea-contributions/idea-contributions.component'
import {IdeaQuestionsComponent} from '../idea-questions/idea-questions.component'
import {LifecycleProgressComponent} from '../lifecycle-progress/lifecycle-progress.component'
import {TitleFieldComponent} from '../title-field/title-field.component'

const stages = lifecycleStageSchema.options
const {shelved} = ideaStageSchema.enum
const {graduated} = lifecycleStageSchema.enum

@Component({
  selector: 'alx-idea-detail',
  imports: [
    CoreStatementFieldComponent,
    HasRefutedAssumptionPipe,
    IdeaAssumptionsComponent,
    IdeaContributionsComponent,
    IdeaQuestionsComponent,
    LifecycleProgressComponent,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatIconButton,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MatSuffix,
    ReactiveFormsModule,
    RouterLink,
    StageLabelPipe,
    TitleFieldComponent
  ],
  templateUrl: './idea-detail.component.html',
  styleUrl: './idea-detail.component.scss'
})
export class IdeaDetailComponent {
  private readonly ideas = inject(IdeasService)
  private readonly problemsService = inject(ProblemsService)
  private readonly clipboard = inject(Clipboard)
  private readonly dialog = inject(MatDialog)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  readonly ideaId = input.required<string>()
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly shelved = shelved
  protected readonly graduated = graduated
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly scales = scaleSchema.options
  protected readonly firstStepLimit = FIRST_STEP_MAX_LENGTH
  protected readonly graduationLinkLimit = GRADUATION_LINK_MAX_LENGTH
  protected readonly idea = signal<Idea | null>(null)
  protected readonly loadFailed = signal(false)
  protected readonly saveFailed = signal(false)
  protected readonly changedElsewhere = signal(false)
  protected readonly deleteRefusal = signal<'conflict' | 'failed' | null>(null)
  protected readonly briefCopyOutcome = signal<'copied' | 'failed' | null>(null)
  private readonly allProblems = signal<Problem[]>([])
  private readonly questionsPanel = viewChild(IdeaQuestionsComponent)
  private readonly assumptionsPanel = viewChild(IdeaAssumptionsComponent)
  private readonly contributionsPanel = viewChild(IdeaContributionsComponent)
  private readonly firstStepField =
    viewChild<ElementRef<HTMLTextAreaElement>>('firstStepField')
  private readonly currentStage =
    viewChild<ElementRef<HTMLParagraphElement>>('currentStage')
  protected readonly unlinkedProblems = computed(() => {
    const linkedIds = new Set(this.idea()?.problems.map(({id}) => id))
    return this.allProblems().filter(({id}) => !linkedIds.has(id))
  })
  protected readonly requirementLabels = STAGE_REQUIREMENT_LABELS
  private readonly stageIndex = computed(() => {
    const stage = this.idea()?.stage ?? null
    return isMovableStage(stage) ? stages.indexOf(stage) : null
  })
  protected readonly nextStage = computed(() => {
    const index = this.stageIndex()
    return index === null ? undefined : stages[index + 1]
  })
  protected readonly earlierStages = computed(() =>
    stages.slice(0, this.stageIndex() ?? 0)
  )
  protected readonly linkForm = new FormGroup({
    problemId: new FormControl<string | null>(null, (control) =>
      Validators.required(control)
    )
  })

  protected readonly graduateForm = new FormGroup({
    link: new FormControl('', {
      nonNullable: true,
      validators: GRADUATION_LINK_VALIDATORS
    })
  })

  protected readonly titleForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: TITLE_VALIDATORS
    })
  })

  protected readonly coreStatementForm = new FormGroup({
    coreStatement: new FormControl('', {
      nonNullable: true,
      validators: CORE_STATEMENT_VALIDATORS
    })
  })

  protected readonly ideaTypeForm = new FormGroup({
    ideaType: new FormControl<IdeaType | null>(null)
  })

  protected readonly scaleForm = new FormGroup({
    scale: new FormControl<Scale | null>(null, (control) =>
      Validators.required(control)
    )
  })

  protected readonly firstStepForm = new FormGroup({
    firstStep: new FormControl('', {
      nonNullable: true,
      validators: [
        (control) => Validators.required(control),
        Validators.pattern(/\S/),
        Validators.maxLength(FIRST_STEP_MAX_LENGTH)
      ]
    })
  })

  private readonly savedTitle = computed(() => this.idea()?.title ?? '')

  private readonly savedCoreStatement = computed(
    () => this.idea()?.coreStatement ?? ''
  )

  // Only a change to the saved First Step refills the field, so another
  // change to the Idea leaves an unsaved draft alone.
  private readonly savedFirstStep = computed(() => this.idea()?.firstStep ?? '')

  constructor() {
    effect(() => {
      void this.reload(this.ideaId())
    })
    effect(() => {
      this.titleForm.reset({title: this.savedTitle()})
    })
    effect(() => {
      this.coreStatementForm.reset({coreStatement: this.savedCoreStatement()})
    })
    effect(() => {
      this.ideaTypeForm.reset({ideaType: this.idea()?.ideaType ?? null})
    })
    effect(() => {
      this.scaleForm.reset({scale: this.idea()?.scale ?? null})
    })
    effect(() => {
      this.firstStepForm.reset({firstStep: this.savedFirstStep()})
    })
  }

  protected async reload(ideaId = this.ideaId()): Promise<void> {
    this.changedElsewhere.set(false)
    this.deleteRefusal.set(null)
    this.briefCopyOutcome.set(null)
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

  protected async rename(idea: Idea): Promise<void> {
    if (this.titleForm.invalid) {
      this.titleForm.markAllAsTouched()
      return
    }
    const title = this.titleForm.getRawValue().title.trim()
    await this.save(() => this.ideas.rename(idea, title))
  }

  protected async rewriteCoreStatement(idea: Idea): Promise<void> {
    if (this.coreStatementForm.invalid) {
      this.coreStatementForm.markAllAsTouched()
      return
    }
    const coreStatement = this.coreStatementForm
      .getRawValue()
      .coreStatement.trim()
    await this.save(() => this.ideas.rewriteCoreStatement(idea, coreStatement))
  }

  protected async setIdeaType(idea: Idea): Promise<void> {
    const {ideaType} = this.ideaTypeForm.getRawValue()
    if (ideaType === null) return
    await this.save(() => this.ideas.setIdeaType(idea, ideaType))
  }

  protected async setScale(idea: Idea): Promise<void> {
    const {scale} = this.scaleForm.getRawValue()
    if (scale === null) {
      this.scaleForm.markAllAsTouched()
      return
    }
    await this.save(() => this.ideas.setScale(idea, scale))
  }

  protected async setFirstStep(idea: Idea): Promise<void> {
    if (this.firstStepForm.invalid) {
      this.firstStepForm.markAllAsTouched()
      return
    }
    const firstStep = this.firstStepForm.getRawValue().firstStep.trim()
    await this.save(() => this.ideas.setFirstStep(idea, firstStep))
  }

  protected async clearFirstStep(idea: Idea): Promise<void> {
    if (await this.save(() => this.ideas.clearFirstStep(idea))) {
      this.firstStepField()?.nativeElement.focus()
    }
  }

  protected async moveTo(idea: Idea, stage: LifecycleStage): Promise<void> {
    await this.changeStage(() => this.ideas.moveStage(idea, stage))
  }

  protected async graduate(idea: Idea): Promise<void> {
    if (this.graduateForm.invalid) {
      this.graduateForm.markAllAsTouched()
      return
    }
    const link = this.graduateForm.getRawValue().link.trim()
    if (await this.changeStage(() => this.ideas.graduate(idea, link))) {
      this.graduateForm.reset()
    }
  }

  protected copyHandOffBrief(handOffBrief: string): void {
    this.briefCopyOutcome.set(
      this.clipboard.copy(handOffBrief) ? 'copied' : 'failed'
    )
  }

  protected async shelve(idea: Idea): Promise<void> {
    await this.changeStage(() => this.ideas.shelve(idea))
  }

  protected async revive(idea: Idea): Promise<void> {
    await this.changeStage(() => this.ideas.revive(idea))
  }

  protected async delete(idea: Idea): Promise<void> {
    const config = new MatDialogConfig<ConfirmDialogData>()
    config.data = {
      title: 'Delete this Idea?',
      message: `“${idea.title}” and its whole history will be removed from the collection for good.`,
      confirmLabel: 'Delete'
    }
    const confirmed: unknown = await firstValueFrom(
      this.dialog.open(ConfirmDialogComponent, config).afterClosed()
    )
    if (confirmed !== true) return
    this.deleteRefusal.set(null)
    try {
      if ((await this.ideas.delete(idea)).status === 'conflict') {
        this.deleteRefusal.set('conflict')
        return
      }
      await this.router.navigateByUrl('/')
    } catch {
      this.deleteRefusal.set('failed')
    }
  }

  protected async addQuestion(
    idea: Idea,
    question: Pick<Question, 'text' | 'blocking'>
  ): Promise<void> {
    if (await this.save(() => this.ideas.addQuestion(idea, question))) {
      this.questionsPanel()?.clearNewQuestion()
    }
  }

  protected async editQuestion(
    idea: Idea,
    {id, text}: Pick<Question, 'id' | 'text'>
  ): Promise<void> {
    if (await this.save(() => this.ideas.editQuestion(idea, id, text))) {
      this.questionsPanel()?.closeEditor()
    }
  }

  protected async answerQuestion(
    idea: Idea,
    {id, answer}: {id: string; answer: string}
  ): Promise<void> {
    if (await this.save(() => this.ideas.answerQuestion(idea, id, answer))) {
      this.questionsPanel()?.closeEditor()
    }
  }

  protected async reopenQuestion(idea: Idea, questionId: string) {
    await this.save(() => this.ideas.reopenQuestion(idea, questionId))
  }

  protected async setQuestionBlocking(
    idea: Idea,
    {id, blocking}: Pick<Question, 'id' | 'blocking'>
  ): Promise<void> {
    if (
      !(await this.save(() =>
        this.ideas.setQuestionBlocking(idea, id, blocking)
      ))
    ) {
      this.questionsPanel()?.undoBlockingChange()
    }
  }

  protected async addNote(idea: Idea, text: string): Promise<void> {
    if (await this.save(() => this.ideas.addNote(idea, text))) {
      this.contributionsPanel()?.clearNewNote()
    }
  }

  protected async addAssumption(idea: Idea, text: string): Promise<void> {
    if (await this.save(() => this.ideas.addAssumption(idea, text))) {
      this.assumptionsPanel()?.clearNewAssumption()
    }
  }

  protected async editAssumption(
    idea: Idea,
    {id, text}: Pick<Assumption, 'id' | 'text'>
  ): Promise<void> {
    if (await this.save(() => this.ideas.editAssumption(idea, id, text))) {
      this.assumptionsPanel()?.closeEditor()
    }
  }

  protected async setAssumptionState(
    idea: Idea,
    {
      assumptionId,
      ...change
    }: Pick<SetAssumptionState, 'assumptionId' | 'state' | 'note'>
  ): Promise<void> {
    if (
      await this.save(() =>
        this.ideas.setAssumptionState(idea, assumptionId, change)
      )
    ) {
      this.assumptionsPanel()?.closeEditor()
    }
  }

  // The button that changed the stage may leave with the old stage, so focus
  // moves to the new stage, which a screen reader then reads out.
  private async changeStage(
    write: () => Promise<WriteOutcome<Idea>>
  ): Promise<boolean> {
    const changed = await this.save(write)
    if (changed) {
      afterNextRender(() => this.currentStage()?.nativeElement.focus(), {
        injector: this.injector
      })
    }
    return changed
  }

  private async save(
    write: () => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<boolean> {
    this.saveFailed.set(false)
    try {
      const outcome = await write()
      if (outcome.status === 'title-taken') {
        this.titleForm.controls.title.setErrors({taken: true})
        this.titleForm.markAllAsTouched()
        return false
      }
      if (outcome.status === 'conflict') {
        this.changedElsewhere.set(true)
        return false
      }
      this.idea.set(outcome.value)
      return true
    } catch {
      this.saveFailed.set(true)
      return false
    }
  }
}
