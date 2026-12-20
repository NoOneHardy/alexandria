import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatError, MatFormField, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import type {Idea} from '@alexandria/common/idea-schema'
import {
  type IdeaStage,
  ideaStageSchema
} from '@alexandria/common/idea-stage-schema'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import {validateGraduationLink} from '../../validation/validate-graduation-link'
import {LifecycleProgressComponent} from '../lifecycle-progress/lifecycle-progress.component'

const stages = lifecycleStageSchema.options
const STAGE_REQUIREMENT_LABELS: Record<StageRequirement, string> = {
  problem: 'A linked Problem',
  scale: 'A Scale',
  'answered-blocking-questions': 'An answer to every Blocking Question',
  'first-step': 'A First Step'
}

@Component({
  selector: 'alx-idea-stage',
  imports: [
    FormField,
    FormRoot,
    LifecycleProgressComponent,
    MatButton,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    StageLabelPipe
  ],
  templateUrl: './idea-stage.component.html',
  styleUrl: './idea-stage.component.scss',
  host: {'[hidden]': 'stage() === null'}
})
// Stays in the page, hidden, while an Idea has no stage, so that a typed
// Graduation Link outlives retyping the Idea to Other and back.
export class IdeaStageComponent {
  readonly stage = input.required<IdeaStage | null>()
  readonly shelvedFrom = input.required<Idea['shelvedFrom']>()
  readonly missingRequirements = input.required<StageRequirement[]>()
  readonly graduationLink = input.required<string | null>()
  readonly readOnly = input.required<boolean>()
  readonly graduate = input.required<(link: string) => Promise<boolean>>()
  readonly moved = output<LifecycleStage>()
  readonly shelved = output()
  readonly revived = output()
  protected readonly shelvedStage = ideaStageSchema.enum.shelved
  protected readonly graduatedStage = lifecycleStageSchema.enum.graduated
  protected readonly requirementLabels = STAGE_REQUIREMENT_LABELS
  private readonly injector = inject(Injector)
  private readonly currentStage =
    viewChild<ElementRef<HTMLParagraphElement>>('currentStage')
  private readonly stageIndex = computed(() => {
    const stage = this.stage()
    return isMovableStage(stage) && !this.readOnly()
      ? stages.indexOf(stage)
      : null
  })
  protected readonly nextStage = computed(() => {
    const index = this.stageIndex()
    return index === null ? undefined : stages[index + 1]
  })
  protected readonly earlierStages = computed(() =>
    stages.slice(0, this.stageIndex() ?? 0)
  )
  protected readonly graduateForm = form(
    signal({link: ''}),
    (graduation) => {
      validateGraduationLink(graduation.link)
    },
    {
      submission: {
        action: async (graduation) => {
          if (await this.graduate()(graduation.link().value().trim())) {
            graduation().reset({link: ''})
          }
        }
      }
    }
  )

  // The button that changed the stage may leave with the old stage, so focus
  // moves to the new stage, which a screen reader then reads out.
  focusCurrentStage(): void {
    afterNextRender(
      () => {
        this.currentStage()?.nativeElement.focus()
      },
      {injector: this.injector}
    )
  }
}
