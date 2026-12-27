import {NgTemplateOutlet} from '@angular/common'
import {Component, type ElementRef, input, viewChild} from '@angular/core'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {GrowthStep} from '../../models/growth-step'
import {BUILDING_FORM_LABELS} from './building-form-labels'

/** The Building an Idea is now and the one it becomes next. */
@Component({
  selector: 'alx-idea-growth',
  imports: [BuildingComponent, IconComponent, NgTemplateOutlet],
  templateUrl: './idea-growth.component.html',
  styleUrl: './idea-growth.component.scss',
  host: {'[class.in-card]': 'inCard()'}
})
export class IdeaGrowthComponent {
  readonly ideaType = input.required<IdeaType>()
  readonly now = input.required<GrowthStep>()
  readonly next = input.required<GrowthStep | null>()
  /** Whether a move just gave the Building its form, so that it grows. */
  readonly grown = input(false)
  /** In the card that leads the start page the drawings stand on its left side. */
  readonly inCard = input(false)
  /** For an example of how Ideas grow, which is in no stage itself. */
  readonly isExample = input(false)
  protected readonly formLabels = BUILDING_FORM_LABELS
  private readonly currentStage =
    viewChild<ElementRef<HTMLParagraphElement>>('currentStage')

  focusCurrentStage(): void {
    this.currentStage()?.nativeElement.focus()
  }
}
