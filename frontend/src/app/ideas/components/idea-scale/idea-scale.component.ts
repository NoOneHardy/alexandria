import {
  Component,
  computed,
  type ElementRef,
  input,
  output,
  viewChild
} from '@angular/core'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import {findLifecycleStage} from '@alexandria/common/find-lifecycle-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import {SCALE_HINTS} from '@alexandria/common/scale-hints'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {type Scale, scaleSchema} from '@alexandria/common/scale-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'

const {spark, explored, shaped} = lifecycleStageSchema.enum

/** The Scale of an Idea, chosen by the Buildings it leads to. */
@Component({
  selector: 'alx-idea-scale',
  imports: [BuildingComponent],
  templateUrl: './idea-scale.component.html',
  styleUrl: './idea-scale.component.scss'
})
export class IdeaScaleComponent {
  readonly idea = input.required<Idea>()
  readonly chosen = output<Scale>()
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly scaleHints = SCALE_HINTS
  private readonly firstChoice =
    viewChild<ElementRef<HTMLButtonElement>>('choiceButton')
  protected readonly choices = computed(() => {
    const idea = this.idea()
    const stage = findLifecycleStage(idea)
    // Scale shows from Shaped on, so an earlier Idea sees what it leads to.
    const shownStage =
      stage === null || stage === spark || stage === explored ? shaped : stage
    return scaleSchema.options.map((scale) => ({
      scale,
      form: chooseBuildingForm({
        ...idea,
        stage: shownStage,
        shelvedFrom: null,
        scale
      })
    }))
  })

  protected choose(scale: Scale): void {
    if (scale !== this.idea().scale) this.chosen.emit(scale)
  }

  focusFirstChoice(): void {
    this.firstChoice()?.nativeElement.focus()
  }
}
