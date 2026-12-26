import {Component, computed, input} from '@angular/core'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {BUILDING_SHAPES} from '../../../shared/components/building/building-shapes'
import {TREE_PARTS} from './tree-parts'

/**
 * The Spark that is laid while an Idea is captured: each required part turns
 * one dashed part of the drawing solid. Screen readers don't get it, so the
 * same must stand beside it as text.
 */
@Component({
  selector: 'alx-spark-bricks',
  templateUrl: './spark-bricks.component.html',
  styleUrl: './spark-bricks.component.scss',
  host: {class: 'alx-sheet-drawing', '[style.color]': 'colour()'}
})
export class SparkBricksComponent {
  /** Whether the Title, the Core Statement and the Idea Type are valid. */
  readonly laid = input.required<readonly boolean[]>()
  readonly ideaType = input.required<IdeaType | null>()
  protected readonly parts = computed(() =>
    this.ideaType() === ideaTypeSchema.enum.other
      ? TREE_PARTS
      : BUILDING_SHAPES.forms.brick
  )
  protected readonly colour = computed(() => {
    const ideaType = this.ideaType()
    return ideaType === null
      ? 'var(--alx-building-outline)'
      : `var(--alx-idea-${ideaType})`
  })
}
