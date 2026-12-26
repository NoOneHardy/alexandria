import {Component, computed, inject, input} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {IdeaNeed} from '../../../shared/models/idea-need'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {IdeaNeedTextPipe} from '../../../shared/pipes/idea-need-text.pipe'
import {LinkHostPipe} from '../../pipes/link-host.pipe'
import {nameNeed} from '../../services/name-need'

/** An Idea in the list: its Building, its Title and one line about it. */
@Component({
  selector: 'alx-idea-row',
  imports: [
    BuildingComponent,
    IconComponent,
    IdeaNeedTextPipe,
    LinkHostPipe,
    RouterLink
  ],
  providers: [IdeaBuildingPipe],
  templateUrl: './idea-row.component.html',
  styleUrl: './idea-row.component.scss',
  // The tooltip names the Idea Type and stage, which the drawing shows only
  // by colour and form.
  host: {'[title]': 'building().label'}
})
export class IdeaRowComponent {
  readonly idea = input.required<Idea>()
  /** Why the Idea needs the person. It stands in the second line. */
  readonly need = input.required<IdeaNeed | null>()
  /**
   * Whether the row stands among what needs the person, where a Merge is one
   * row for all its Ideas.
   */
  readonly amongNeeds = input.required<boolean>()
  /** Says where a Graduated Idea continues instead of its Core Statement. */
  readonly namesGraduationLink = input.required<boolean>()
  readonly changedByAgents = input.required<boolean>()
  protected readonly name = computed(() =>
    nameNeed(this.idea(), this.amongNeeds() ? this.need() : null)
  )
  private readonly ideaBuilding = inject(IdeaBuildingPipe)
  protected readonly building = computed(() =>
    this.ideaBuilding.transform(this.idea())
  )
}
