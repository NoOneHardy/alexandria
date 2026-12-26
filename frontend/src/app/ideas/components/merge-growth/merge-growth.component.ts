import {Component, computed, input} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'

/** The Buildings of several Ideas and the Brick they become, for the card that leads the start page. */
@Component({
  selector: 'alx-merge-growth',
  imports: [BuildingComponent, IconComponent, IdeaBuildingPipe],
  templateUrl: './merge-growth.component.html',
  styleUrl: './merge-growth.component.scss'
})
export class MergeGrowthComponent {
  readonly originals = input.required<Idea[]>()
  protected readonly crowd = computed(() => {
    const count = this.originals().length
    return count < 3 ? 'few' : count === 3 ? 'three' : 'many'
  })
}
