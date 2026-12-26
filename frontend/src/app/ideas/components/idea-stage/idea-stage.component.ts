import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import {listStageRequirements} from '@alexandria/common/list-stage-requirements'
import {scaleSchema} from '@alexandria/common/scale-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {FieldComponent} from '../../../shared/components/field/field.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {ClearOfMessageDirective} from '../../../shared/directives/clear-of-message.directive'
import {FieldControlDirective} from '../../../shared/directives/field-control.directive'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import {validateGraduationLink} from '../../validation/validate-graduation-link'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'
import {BUILDING_FORM_LABELS} from './building-form-labels'

const stages = lifecycleStageSchema.options
const {explored, graduated} = lifecycleStageSchema.enum

const MET_REQUIREMENT_LABELS: Record<StageRequirement, string> = {
  problem: 'A Problem is linked',
  scale: 'The Scale is set',
  'answered-blocking-questions': 'No Blocking Question is open',
  'first-step': 'The First Step is written'
}

interface Gate {
  requirement: StageRequirement
  met: boolean
  label: string
}

/**
 * The Building an Idea is now, the one it becomes next and what is missing
 * for that, with the actions that change its stage.
 */
@Component({
  selector: 'alx-idea-stage',
  imports: [
    BuildingComponent,
    CdkMenu,
    CdkMenuItem,
    ClearOfMessageDirective,
    FieldComponent,
    FieldControlDirective,
    FormField,
    FormRoot,
    IconComponent,
    IdeaBuildingPipe,
    SaveRefusalComponent,
    MenuTriggerDirective,
    StageLabelPipe
  ],
  templateUrl: './idea-stage.component.html',
  styleUrl: './idea-stage.component.scss'
})
export class IdeaStageComponent {
  readonly idea = input.required<Idea>()
  readonly readOnly = input.required<boolean>()
  /** Whether a move just gave the Building its form, so that it grows. */
  readonly grown = input.required<boolean>()
  /**
   * Whether its main button is the next action of the page. It is not while a
   * Proposal waits, whose "Approve" is then the one filled button.
   */
  readonly leads = input.required<boolean>()
  readonly graduate = input.required<(link: string) => Promise<boolean>>()
  readonly moved = output<LifecycleStage>()
  readonly shelved = output()
  readonly revived = output()
  /** A missing requirement was pressed: its form is wanted. */
  readonly requirementOpened = output<StageRequirement>()
  protected readonly shelvedStage = ideaStageSchema.enum.shelved
  protected readonly graduatedStage = graduated
  protected readonly formLabels = BUILDING_FORM_LABELS
  private readonly currentStage =
    viewChild<ElementRef<HTMLParagraphElement>>('currentStage')
  private readonly stageIndex = computed(() => {
    const {stage} = this.idea()
    return isMovableStage(stage) && !this.readOnly()
      ? stages.indexOf(stage)
      : null
  })
  private readonly forms = inject(IdeaFormsService)
  protected readonly nextStageKey = computed(() =>
    this.forms.buildNextStageKey()
  )
  protected readonly movingOn = computed(() =>
    this.forms.isWaitingAtButton(this.nextStageKey())
  )
  protected readonly nextStage = computed(() => {
    const index = this.stageIndex()
    return index === null ? undefined : stages[index + 1]
  })
  protected readonly earlierStages = computed(() =>
    stages.slice(0, this.stageIndex() ?? 0).reverse()
  )
  protected readonly nextForms = computed((): BuildingForm[] => {
    const nextStage = this.nextStage()
    if (nextStage === undefined) return []
    const {scale} = this.idea()
    // Until the Scale is chosen, a Construction Site can grow either way.
    const scales =
      scale === null && nextStage !== explored ? scaleSchema.options : [scale]
    return scales.map((possibleScale) =>
      chooseBuildingForm({
        ...this.idea(),
        stage: nextStage,
        shelvedFrom: null,
        scale: possibleScale
      })
    )
  })
  protected readonly stageName = computed(() => {
    const {stage} = this.idea()
    return stage === null ? 'Other' : STAGE_LABELS[stage]
  })
  protected readonly gates = computed((): Gate[] => {
    const nextStage = this.nextStage()
    const {missingRequirements} = this.idea()
    if (
      nextStage === undefined ||
      (nextStage === graduated && missingRequirements.length === 0)
    ) {
      return []
    }
    return listStageRequirements(nextStage).map((requirement) => {
      const met = !missingRequirements.includes(requirement)
      return {
        requirement,
        met,
        label: met
          ? MET_REQUIREMENT_LABELS[requirement]
          : this.nameMissingRequirement(requirement)
      }
    })
  })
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
    this.currentStage()?.nativeElement.focus()
  }

  private nameMissingRequirement(requirement: StageRequirement): string {
    switch (requirement) {
      case 'problem':
        return 'Link a Problem'
      case 'scale':
        return 'Choose the Scale'
      case 'answered-blocking-questions': {
        const openCount = this.idea().questions.filter(
          ({blocking, answer}) => blocking && answer === null
        ).length
        return openCount === 1
          ? 'Answer the Blocking Question'
          : `Answer ${openCount.toString()} Blocking Questions`
      }
      case 'first-step':
        return 'Write the First Step'
    }
  }
}
