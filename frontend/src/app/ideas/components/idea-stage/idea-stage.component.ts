import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {
  Component,
  computed,
  inject,
  input,
  output,
  viewChild
} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import {listStageRequirements} from '@alexandria/common/list-stage-requirements'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {ClearOfMessageDirective} from '../../../shared/directives/clear-of-message.directive'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import {findNextStage} from '../../../shared/services/find-next-stage'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import {StayingPartsPipe} from '../../pipes/staying-parts.pipe'
import type {LooseEnd} from '../../models/loose-end'
import {GraduationLinkDraftsService} from '../../services/graduation-link-drafts.service'
import {GraduationFormComponent} from '../graduation-form/graduation-form.component'
import {buildCurrentStep} from '../../services/build-current-step'
import {buildNextStep} from '../../services/build-next-step'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'
import {nameMissingRequirement} from '../../services/name-missing-requirement'
import {IdeaGrowthComponent} from '../idea-growth/idea-growth.component'

const stages = lifecycleStageSchema.options
const {graduated} = lifecycleStageSchema.enum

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
    CdkMenu,
    CdkMenuItem,
    ClearOfMessageDirective,
    GraduationFormComponent,
    IconComponent,
    IdeaGrowthComponent,
    SaveRefusalComponent,
    MenuTriggerDirective,
    StageLabelPipe,
    StayingPartsPipe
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
  readonly openProposals = input.required<readonly Proposal[]>()
  readonly graduate = input.required<(link: string) => Promise<boolean>>()
  readonly moved = output<LifecycleStage>()
  readonly shelved = output()
  readonly revived = output()
  /** A missing requirement was pressed: its form is wanted. */
  readonly requirementOpened = output<StageRequirement>()
  /** A loose end was pressed: the page leads to it. */
  readonly looseEndOpened = output<LooseEnd['place']>()
  protected readonly shelvedStage = ideaStageSchema.enum.shelved
  protected readonly graduatedStage = graduated
  private readonly growth = viewChild(IdeaGrowthComponent)
  private readonly stageIndex = computed(() => {
    const {stage} = this.idea()
    return isMovableStage(stage) && !this.readOnly()
      ? stages.indexOf(stage)
      : null
  })
  private readonly forms = inject(IdeaFormsService)
  private readonly graduationLinks = inject(GraduationLinkDraftsService)
  protected readonly nextStageKey = computed(() =>
    this.forms.buildNextStageKey()
  )
  protected readonly movingOn = computed(() =>
    this.forms.isWaitingAtButton(this.nextStageKey())
  )
  protected readonly nextStage = computed(() =>
    this.readOnly() ? null : findNextStage(this.idea())
  )
  protected readonly earlierStages = computed(() =>
    stages.slice(0, this.stageIndex() ?? 0).reverse()
  )
  protected readonly currentStep = computed(() => buildCurrentStep(this.idea()))
  protected readonly nextStep = computed(() => {
    const nextStage = this.nextStage()
    const idea = this.idea()
    return nextStage === null
      ? null
      : buildNextStep(idea, nextStage, this.graduationLinks.read(idea.id))
  })
  protected readonly gates = computed((): Gate[] => {
    const nextStage = this.nextStage()
    const {missingRequirements} = this.idea()
    if (
      nextStage === null ||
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
          : nameMissingRequirement(requirement, this.idea())
      }
    })
  })
  // The button that changed the stage may leave with the old stage, so focus
  // moves to the new stage, which a screen reader then reads out.
  focusCurrentStage(): void {
    this.growth()?.focusCurrentStage()
  }
}
