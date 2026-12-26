import {Component, computed, inject, input} from '@angular/core'
import {type FieldTree, FormField} from '@angular/forms/signals'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {LinkHostPipe} from '../../pipes/link-host.pipe'

/** An Idea in the list: its Building, its Title and one line about it. */
@Component({
  selector: 'alx-idea-row',
  imports: [BuildingComponent, FormField, LinkHostPipe, RouterLink],
  providers: [IdeaBuildingPipe],
  templateUrl: './idea-row.component.html',
  styleUrl: './idea-row.component.scss',
  // The tooltip names the Idea Type and stage, which the drawing shows only
  // by colour and form.
  host: {'[title]': 'building().label'}
})
export class IdeaRowComponent {
  readonly idea = input.required<Idea>()
  /** What waits for a decision at the Idea. It stands in the second line. */
  readonly note = input.required<string | null>()
  /** Says where a Graduated Idea continues instead of its Core Statement. */
  readonly namesGraduationLink = input.required<boolean>()
  readonly changedByAgents = input.required<boolean>()
  readonly mergeSelection = input<FieldTree<boolean>>()
  private readonly ideaBuilding = inject(IdeaBuildingPipe)
  protected readonly building = computed(() =>
    this.ideaBuilding.transform(this.idea())
  )
}
