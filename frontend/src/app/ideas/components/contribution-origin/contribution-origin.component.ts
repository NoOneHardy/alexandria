import {DatePipe} from '@angular/common'
import {Component, input} from '@angular/core'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {DayLabelPipe} from '../../pipes/day-label.pipe'

/** Who made a Contribution, through which Agent and, if that is known, when. */
@Component({
  selector: 'alx-contribution-origin',
  imports: [DatePipe, DayLabelPipe],
  templateUrl: './contribution-origin.component.html',
  host: {class: 'alx-meta'}
})
export class ContributionOriginComponent {
  readonly contribution = input.required<Contribution>()
  /** Gives the exact time instead of the day. */
  readonly exact = input(false)
}
