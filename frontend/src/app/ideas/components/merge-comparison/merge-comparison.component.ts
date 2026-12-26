import {Component, computed, input, output} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {ClearOfMessageDirective} from '../../../shared/directives/clear-of-message.directive'
import {listInheritance} from '../../services/list-inheritance'
import {totalInheritance} from '../../services/total-inheritance'
import {MergeOriginalComponent} from '../merge-original/merge-original.component'

/**
 * The Ideas of a Merge beside the new Spark: what goes along, what stays behind
 * and what the Spark starts with. Whoever shows it puts in what stands below
 * the Ideas, what the Spark is called (`newSpark`) and the buttons (`actions`).
 */
@Component({
  selector: 'alx-merge-comparison',
  imports: [BuildingComponent, ClearOfMessageDirective, MergeOriginalComponent],
  templateUrl: './merge-comparison.component.html',
  styleUrl: './merge-comparison.component.scss',
  host: {'[class.spark-first]': 'sparkFirst()'}
})
export class MergeComparisonComponent {
  readonly originals = input.required<Idea[]>()
  /** The Idea Type of the new Spark, or null while none is chosen. */
  readonly ideaType = input.required<IdeaType | null>()
  /** Whether an Idea can be left out of the Merge. */
  readonly ideasRemovable = input.required<boolean>()
  /** Whether the Core Statement of an Idea can be taken over. */
  readonly textsUsable = input.required<boolean>()
  /** On the phone the new Spark then stands above the Ideas. */
  readonly sparkFirst = input.required<boolean>()
  readonly leftOut = output<Idea>()
  readonly coreStatementUsed = output<Idea>()
  protected readonly defaultIdeaType = ideaTypeSchema.enum.software
  private readonly inheritance = computed(() =>
    listInheritance(this.originals())
  )
  protected readonly ideaCountByProblem = computed(
    () =>
      new Map(
        this.inheritance().problems.map(({problem, ideaCount}) => [
          problem.id,
          ideaCount
        ])
      )
  )
  protected readonly totals = computed(() =>
    totalInheritance(this.inheritance())
  )
}
