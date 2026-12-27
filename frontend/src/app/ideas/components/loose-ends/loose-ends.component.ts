import {Component, input, output} from '@angular/core'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {LooseEnd} from '../../models/loose-end'

/**
 * What deserves a second look before an Idea Graduates, with the way to each
 * point. It never stands in the way.
 */
@Component({
  selector: 'alx-loose-ends',
  imports: [IconComponent],
  templateUrl: './loose-ends.component.html',
  styleUrl: './loose-ends.component.scss'
})
export class LooseEndsComponent {
  readonly looseEnds = input.required<readonly LooseEnd[]>()
  /** How many Questions or Assumptions of each point are shown. */
  readonly shownTexts = input.required<number>()
  readonly opened = output<LooseEnd['place']>()
}
