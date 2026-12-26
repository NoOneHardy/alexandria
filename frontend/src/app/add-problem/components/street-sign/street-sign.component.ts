import {Component, input} from '@angular/core'

/**
 * The street of a new Problem: its Title makes the sign, and its statement lays
 * the ground. Screen readers don't get it, so the same must stand beside it as
 * text.
 */
@Component({
  selector: 'alx-street-sign',
  templateUrl: './street-sign.component.html',
  styleUrl: './street-sign.component.scss',
  host: {class: 'alx-sheet-drawing'}
})
export class StreetSignComponent {
  readonly titleValid = input.required<boolean>()
  readonly statementValid = input.required<boolean>()
}
