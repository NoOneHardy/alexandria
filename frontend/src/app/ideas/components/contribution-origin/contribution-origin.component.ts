import {Component, inject, input} from '@angular/core'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {SessionService} from '../../../shared/services/session.service'
import {ContributorNamePipe} from '../../pipes/contributor-name.pipe'
import {DayLabelPipe} from '../../../shared/pipes/day-label.pipe'

/** Who made a Contribution, through which Agent and, if that is known, when. */
@Component({
  selector: 'alx-contribution-origin',
  imports: [ContributorNamePipe, DayLabelPipe],
  templateUrl: './contribution-origin.component.html',
  styleUrl: './contribution-origin.component.scss'
})
export class ContributionOriginComponent {
  protected readonly reader = inject(SessionService).account
  readonly contribution = input.required<Contribution>()
  /** Left out where the day stands above, as in the History. */
  readonly dayShown = input(true)
}
