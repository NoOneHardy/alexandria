import {Component, input, model} from '@angular/core'
import {
  MatExpansionPanel,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle
} from '@angular/material/expansion'
import {MATERIAL_ANIMATIONS} from '@angular/material/core'

let rowCount = 0

/**
 * One part of a record, such as the Questions of an Idea, as a closed row with
 * a one-line summary. It opens to what is put inside it. The row has no
 * surface of its own: several rows stand on one, with a line between them.
 */
@Component({
  selector: 'alx-summary-row',
  imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle],
  templateUrl: './summary-row.component.html',
  styleUrl: './summary-row.component.scss',
  // The row opens at once: while Material fades the content in, nothing in
  // it can take the focus, and a form that opens with its row needs it.
  viewProviders: [
    {provide: MATERIAL_ANIMATIONS, useValue: {animationsDisabled: true}}
  ]
})
export class SummaryRowComponent {
  readonly title = input.required<string>()
  /** What the row holds, in one line; shown while the row is closed. */
  readonly summary = input.required<string>()
  readonly open = model(false)
  protected readonly summaryId = `alx-summary-row-summary-${String(++rowCount)}`
}
