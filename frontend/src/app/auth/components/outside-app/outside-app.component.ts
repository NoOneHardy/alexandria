import {booleanAttribute, Component, computed, input} from '@angular/core'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'

interface InventedBuilding {
  form: BuildingForm
  ideaType: IdeaType
  widthPx: number
  colorless?: true
}

// Invented: before someone is logged in, no real Idea and no count may show.
const LIVELY_STREET: readonly InventedBuilding[] = [
  {form: 'scenery', ideaType: ideaTypeSchema.enum.other, widthPx: 70},
  {form: 'brick', ideaType: ideaTypeSchema.enum.software, widthPx: 80},
  {
    form: 'construction-site',
    ideaType: ideaTypeSchema.enum['physical-product'],
    widthPx: 130
  },
  {form: 'hut', ideaType: ideaTypeSchema.enum['creative-work'], widthPx: 130},
  {form: 'supermarket', ideaType: ideaTypeSchema.enum.business, widthPx: 140},
  {form: 'house', ideaType: ideaTypeSchema.enum.software, widthPx: 140},
  {form: 'scenery', ideaType: ideaTypeSchema.enum.other, widthPx: 90},
  {form: 'skyscraper', ideaType: ideaTypeSchema.enum.business, widthPx: 150},
  {
    form: 'mansion',
    ideaType: ideaTypeSchema.enum['physical-product'],
    widthPx: 150
  },
  {form: 'tower-complex', ideaType: ideaTypeSchema.enum.software, widthPx: 160},
  {form: 'scenery', ideaType: ideaTypeSchema.enum.other, widthPx: 70}
]
const DEAD_END_STREET: readonly InventedBuilding[] = [
  {form: 'scenery', ideaType: ideaTypeSchema.enum.other, widthPx: 70},
  {
    form: 'brick',
    ideaType: ideaTypeSchema.enum.other,
    widthPx: 80,
    colorless: true
  },
  {form: 'scenery', ideaType: ideaTypeSchema.enum.other, widthPx: 90}
]

/**
 * A screen outside the app, such as Log in. The consent screen for an Agent has
 * a layout of its own and takes only the classes `alx-outside` and
 * `alx-app-name`.
 */
@Component({
  selector: 'alx-outside-app',
  imports: [BuildingComponent],
  templateUrl: './outside-app.component.html',
  styleUrl: './outside-app.component.scss',
  host: {class: 'alx-outside'}
})
export class OutsideAppComponent {
  // A screen where the person can't go on, such as a refusal: its street is
  // nearly empty.
  readonly deadEnd = input(false, {transform: booleanAttribute})
  protected readonly street = computed(() =>
    this.deadEnd() ? DEAD_END_STREET : LIVELY_STREET
  )
}
