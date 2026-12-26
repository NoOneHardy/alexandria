import {Component, input, output} from '@angular/core'
import {IconComponent} from '../../../shared/components/icon/icon.component'

/** An Idea or a Problem the new Idea will be linked to, with the button that takes it off again. */
@Component({
  selector: 'alx-linked-row',
  imports: [IconComponent],
  templateUrl: './linked-row.component.html',
  styleUrl: './linked-row.component.scss'
})
export class LinkedRowComponent {
  readonly title = input.required<string>()
  /** The kind of a Link, or that a Problem is new. */
  readonly note = input.required<string>()
  /** Without it, the row offers no change. */
  readonly changeLabel = input('')
  readonly removeLabel = input.required<string>()
  readonly changeRequested = output()
  readonly removed = output()
}
