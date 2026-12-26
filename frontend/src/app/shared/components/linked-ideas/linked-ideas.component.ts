import {Component, computed, input} from '@angular/core'
import type {StreetIdea} from '@alexandria/common/street-idea-schema'
import {IdeaBuildingPipe} from '../../pipes/idea-building.pipe'
import {StageOrTypePipe} from '../../pipes/stage-or-type.pipe'
import {BuildingComponent} from '../building/building.component'

const IDEAS_WITHOUT_SCROLLING = 5

/** The Ideas linked to a Problem, as a dialog about the Problem names them. */
@Component({
  selector: 'alx-linked-ideas',
  imports: [BuildingComponent, IdeaBuildingPipe, StageOrTypePipe],
  templateUrl: './linked-ideas.component.html',
  styleUrl: './linked-ideas.component.scss'
})
export class LinkedIdeasComponent {
  readonly ideas = input.required<readonly StreetIdea[]>()
  protected readonly scrolls = computed(
    () => this.ideas().length > IDEAS_WITHOUT_SCROLLING
  )
}
