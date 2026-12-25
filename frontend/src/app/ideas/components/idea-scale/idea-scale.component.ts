import {
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import {findLifecycleStage} from '@alexandria/common/find-lifecycle-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {type Scale, scaleSchema} from '@alexandria/common/scale-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'

const {spark, explored, shaped} = lifecycleStageSchema.enum

const SCALE_HINTS: Record<Scale, string> = {
  small: 'One person or a small team could make it',
  large: 'It needs more people, money or time than that'
}

/** The Scale of an Idea, chosen by the Buildings it leads to. */
@Component({
  selector: 'alx-idea-scale',
  imports: [BuildingComponent, FormField, MatRadioButton, MatRadioGroup],
  templateUrl: './idea-scale.component.html',
  styleUrl: './idea-scale.component.scss'
})
export class IdeaScaleComponent {
  readonly idea = input.required<Idea>()
  readonly chosen = output<Scale>()
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly scaleHints = SCALE_HINTS
  private readonly firstChoice = viewChild(MatRadioButton)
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

  // The mark saves at once, so the form holds nothing but the Scale shown.
  protected readonly scaleForm = form(
    signal<{scale: Scale | null}>({scale: null})
  )

  constructor() {
    effect(() => {
      this.showSavedScale()
    })
    effect(() => {
      const scale = this.scaleForm.scale().value()
      if (scale !== null && scale !== untracked(this.idea).scale) {
        this.chosen.emit(scale)
      }
    })
  }

  // A choice that was not saved leaves the Idea as it was, so nothing else
  // moves the mark back.
  undoChoice(): void {
    this.showSavedScale()
  }

  focusFirstChoice(): void {
    this.firstChoice()?.focus()
  }

  private showSavedScale(): void {
    this.scaleForm().reset({scale: this.idea().scale})
  }
}
