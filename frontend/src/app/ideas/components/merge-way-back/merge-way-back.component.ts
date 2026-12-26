import {Component, input} from '@angular/core'
import {RouterLink} from '@angular/router'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {MergeOrigin} from '../../models/merge-origin'

/** The link from a Merge back to where it was opened. */
@Component({
  selector: 'alx-merge-way-back',
  imports: [IconComponent, RouterLink],
  templateUrl: './merge-way-back.component.html',
  styleUrl: './merge-way-back.component.scss'
})
export class MergeWayBackComponent {
  readonly origin = input.required<MergeOrigin>()
}
