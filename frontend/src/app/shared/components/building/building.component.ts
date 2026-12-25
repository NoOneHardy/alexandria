import {Component, computed, input} from '@angular/core'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {BuildingState} from '../../models/building-state'
import {BUILDING_SHAPES} from './building-shapes'

/**
 * An Idea drawn as its Building. `--alx-building-size` sets how wide it is.
 */
@Component({
  selector: 'alx-building',
  templateUrl: './building.component.html',
  styleUrl: './building.component.scss',
  host: {'[style.color]': "'var(--alx-idea-' + ideaType() + ')'"}
})
export class BuildingComponent {
  readonly form = input.required<BuildingForm>()
  readonly ideaType = input.required<IdeaType>()
  /**
   * `dashed` is the outline of a Building that isn't there yet, such as the
   * Brick of a new Spark. `merged` is grey, `shelved` grey with boards over it.
   */
  readonly state = input<BuildingState>('solid')
  /** The forms the Idea can take next, as dashed outlines beside the Building. */
  readonly nextForms = input<readonly BuildingForm[]>([])
  /** Stands on a plate below the drawing: below the next form when there is one. */
  readonly address = input<string | null>(null)
  /** Says for screen readers what the drawing shows. Without it, the drawing is hidden from them. */
  readonly label = input<string | null>(null)
  protected readonly shapes = BUILDING_SHAPES
  protected readonly drawingGroups = computed((): DrawingGroup[] => {
    const nextForms = this.nextForms()
    const building: DrawingGroup = {
      drawings: [{form: this.form(), state: this.state()}],
      label: this.label(),
      address: nextForms.length === 0 ? this.address() : null
    }
    if (nextForms.length === 0) return [building]
    const nextOutlines: DrawingGroup = {
      drawings: nextForms.map((form) => ({form, state: 'dashed'})),
      label: null,
      address: this.address()
    }
    return [building, nextOutlines]
  })
}

interface Drawing {
  form: BuildingForm
  state: BuildingState
}

// The Building, or the outlines of its next forms, with the plate below them.
interface DrawingGroup {
  drawings: Drawing[]
  label: string | null
  address: string | null
}
