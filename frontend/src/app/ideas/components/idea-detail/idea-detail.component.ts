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
import {form, FormField, FormRoot} from '@angular/forms/signals'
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
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {HasRefutedAssumptionPipe} from '../../pipes/has-refuted-assumption.pipe'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import type {QuestionAnswer} from '../../models/question-answer'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import {IdeasService} from '../../services/ideas.service'
import {requireProblem} from '../../validation/require-problem'
import {requireScale} from '../../validation/require-scale'
import {ideaTitleTakenError} from '../../validation/idea-title-taken-error'
import {validateCoreStatement} from '../../validation/validate-core-statement'
import {validateFirstStep} from '../../validation/validate-first-step'
import {validateGraduationLink} from '../../validation/validate-graduation-link'
import {validateTitle} from '../../validation/validate-title'
import {CoreStatementFieldComponent} from '../core-statement-field/core-statement-field.component'
import {IdeaAssumptionsComponent} from '../idea-assumptions/idea-assumptions.component'
import {IdeaContributionsComponent} from '../idea-contributions/idea-contributions.component'
import {IdeaQuestionsComponent} from '../idea-questions/idea-questions.component'
import {LifecycleProgressComponent} from '../lifecycle-progress/lifecycle-progress.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'

const stages = lifecycleStageSchema.options
const {shelved} = ideaStageSchema.enum
const {graduated} = lifecycleStageSchema.enum
const STAGE_REQUIREMENT_LABELS: Record<StageRequirement, string> = {
  problem: 'A linked Problem',
  scale: 'A Scale',
  'answered-blocking-questions': 'An answer to every Blocking Question',
  'first-step': 'A First Step'
}

type SaveResult = 'saved' | 'title-taken' | 'not-saved'

@Component({
  selector: 'alx-idea-detail',
  imports: [
    CoreStatementFieldComponent,
    FormField,
    FormRoot,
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
  protected readonly idea = signal<Idea | null>(null)
  protected readonly loadFailed = signal(false)
  protected readonly saveFailed = signal(false)
  protected readonly changedElsewhere = signal(false)
  protected readonly deleteRefusal = signal<'conflict' | 'failed' | null>(null)
  protected readonly briefCopyOutcome = signal<'copied' | 'failed' | null>(null)
  private readonly allProblems = signal<Problem[]>([])
  private readonly questionsPanel = viewChild(IdeaQuestionsComponent)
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
  protected readonly linkForm = form(
    signal<{problemId: string | null}>({problemId: null}),
    (link) => {
      requireProblem(link.problemId)
    },
    {
      submission: {
        action: async (link) => {
          const {problemId} = link().value()
          if (problemId === null) return
          if (
            await this.save((idea) => this.ideas.linkProblem(idea, problemId))
          ) {
            link().reset({problemId: null})
          }
        }
      }
    }
  )

  protected readonly graduateForm = form(
    signal({link: ''}),
    (graduation) => {
      validateGraduationLink(graduation.link)
    },
    {
      submission: {
        action: async (graduation) => {
          const link = graduation.link().value().trim()
          if (
            await this.changeStage((idea) => this.ideas.graduate(idea, link))
          ) {
            graduation().reset({link: ''})
          }
        }
      }
    }
  )

  protected readonly titleForm = form(
    signal({title: ''}),
    (rename) => {
      validateTitle(rename.title)
    },
    {
      submission: {
        action: async (rename) => {
          const title = rename.title().value().trim()
          const result = await this.saveWithResult((idea) =>
            this.ideas.rename(idea, title)
          )
          return result === 'title-taken'
            ? ideaTitleTakenError(rename.title)
            : undefined
        }
      }
    }
  )

  protected readonly coreStatementForm = form(
    signal({coreStatement: ''}),
    (rewrite) => {
      validateCoreStatement(rewrite.coreStatement)
    },
    {
      submission: {
        action: async (rewrite) => {
          const coreStatement = rewrite.coreStatement().value().trim()
          await this.save((idea) =>
            this.ideas.rewriteCoreStatement(idea, coreStatement)
          )
        }
      }
    }
  )

  protected readonly ideaTypeForm = form(
    signal<{ideaType: IdeaType | null}>({ideaType: null}),
    {
      submission: {
        action: async (retype) => {
          const {ideaType} = retype().value()
          if (ideaType === null) return
          await this.save((idea) => this.ideas.setIdeaType(idea, ideaType))
        }
      }
    }
  )

  protected readonly scaleForm = form(
    signal<{scale: Scale | null}>({scale: null}),
    (scaling) => {
      requireScale(scaling.scale)
    },
    {
      submission: {
        action: async (scaling) => {
          const {scale} = scaling().value()
          if (scale === null) return
          await this.save((idea) => this.ideas.setScale(idea, scale))
        }
      }
    }
  )

  protected readonly firstStepForm = form(
    signal({firstStep: ''}),
    (step) => {
      validateFirstStep(step.firstStep)
    },
    {
      submission: {
        action: async (step) => {
          const firstStep = step.firstStep().value().trim()
          await this.save((idea) => this.ideas.setFirstStep(idea, firstStep))
        }
      }
    }
  )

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
      this.titleForm().reset({title: this.savedTitle()})
    })
    effect(() => {
      this.coreStatementForm().reset({
        coreStatement: this.savedCoreStatement()
      })
    })
    effect(() => {
      this.ideaTypeForm().reset({ideaType: this.idea()?.ideaType ?? null})
    })
    effect(() => {
      this.scaleForm().reset({scale: this.idea()?.scale ?? null})
    })
    effect(() => {
      this.firstStepForm().reset({firstStep: this.savedFirstStep()})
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

  protected async unlink(idea: Idea, problemId: string): Promise<void> {
    await this.save(() => this.ideas.unlinkProblem(idea, problemId))
  }

  protected async clearFirstStep(idea: Idea): Promise<void> {
    if (await this.save(() => this.ideas.clearFirstStep(idea))) {
      this.firstStepField()?.nativeElement.focus()
    }
  }

  protected async moveTo(idea: Idea, stage: LifecycleStage): Promise<void> {
    await this.changeStage(() => this.ideas.moveStage(idea, stage))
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
      await this.router.navigateByUrl('/ideas')
    } catch {
      this.deleteRefusal.set('failed')
    }
  }

  protected readonly addQuestion = (
    question: Pick<Question, 'text' | 'blocking'>
  ): Promise<boolean> =>
    this.save((idea) => this.ideas.addQuestion(idea, question))

  protected readonly editQuestion = ({
    id,
    text
  }: Pick<Question, 'id' | 'text'>): Promise<boolean> =>
    this.save((idea) => this.ideas.editQuestion(idea, id, text))

  protected readonly answerQuestion = ({
    id,
    answer
  }: QuestionAnswer): Promise<boolean> =>
    this.save((idea) => this.ideas.answerQuestion(idea, id, answer))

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

  protected readonly addNote = (text: string): Promise<boolean> =>
    this.save((idea) => this.ideas.addNote(idea, text))

  protected readonly addAssumption = (text: string): Promise<boolean> =>
    this.save((idea) => this.ideas.addAssumption(idea, text))

  protected readonly editAssumption = ({
    id,
    text
  }: Pick<Assumption, 'id' | 'text'>): Promise<boolean> =>
    this.save((idea) => this.ideas.editAssumption(idea, id, text))

  protected readonly setAssumptionState = ({
    assumptionId,
    ...change
  }: Pick<
    SetAssumptionState,
    'assumptionId' | 'state' | 'note'
  >): Promise<boolean> =>
    this.save((idea) =>
      this.ideas.setAssumptionState(idea, assumptionId, change)
    )

  // The button that changed the stage may leave with the old stage, so focus
  // moves to the new stage, which a screen reader then reads out.
  private async changeStage(
    write: (idea: Idea) => Promise<WriteOutcome<Idea>>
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
    write: (idea: Idea) => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<boolean> {
    return (await this.saveWithResult(write)) === 'saved'
  }

  private async saveWithResult(
    write: (idea: Idea) => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    const idea = this.idea()
    if (idea === null) return 'not-saved'
    this.saveFailed.set(false)
    try {
      const outcome = await write(idea)
      if (outcome.status === 'title-taken') return 'title-taken'
      if (outcome.status === 'conflict') {
        this.changedElsewhere.set(true)
        return 'not-saved'
      }
      this.idea.set(outcome.value)
      return 'saved'
    } catch {
      this.saveFailed.set(true)
      return 'not-saved'
    }
  }
}
