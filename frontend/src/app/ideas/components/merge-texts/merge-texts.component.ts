import {Component, input} from '@angular/core'
import type {FieldTree} from '@angular/forms/signals'
import {CoreStatementFieldComponent} from '../../../shared/components/core-statement-field/core-statement-field.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'

/** The fields for what the new Spark of a Merge is called and says. */
@Component({
  selector: 'alx-merge-texts',
  imports: [CoreStatementFieldComponent, TitleFieldComponent],
  templateUrl: './merge-texts.component.html',
  styleUrl: './merge-texts.component.scss'
})
export class MergeTextsComponent {
  readonly titleField = input.required<FieldTree<string>>()
  readonly coreStatementField = input.required<FieldTree<string>>()
  readonly titleHint = input('')
}
