import {Component, computed, inject, input} from '@angular/core'
import {type FieldTree, FormField} from '@angular/forms/signals'
import {MatCheckbox} from '@angular/material/checkbox'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {
  type ProposalKind,
  proposalKindSchema
} from '@alexandria/common/proposal-kind-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {LinkHostPipe} from '../../pipes/link-host.pipe'

/** An Idea in the list: its Building, its Title and one line about it. */
@Component({
  selector: 'alx-idea-row',
  imports: [
    BuildingComponent,
    FormField,
    LinkHostPipe,
    MatCheckbox,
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
  /** The kind of open Proposal that concerns the Idea, if one does. */
  readonly openProposal = input.required<ProposalKind | null>()
  readonly changedByAgents = input.required<boolean>()
  readonly mergeSelection = input<FieldTree<boolean>>()
  private readonly ideaBuilding = inject(IdeaBuildingPipe)
  protected readonly building = computed(() =>
    this.ideaBuilding.transform(this.idea())
  )
  protected readonly mergeProposal = proposalKindSchema.enum.merge
}
