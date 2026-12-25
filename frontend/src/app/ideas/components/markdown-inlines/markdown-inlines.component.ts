import {Component, input} from '@angular/core'
import type {MarkdownInline} from '../../models/markdown-inline'

/** The text of one block of a Markdown document, with its formatting. */
@Component({
  selector: 'alx-markdown-inlines',
  templateUrl: './markdown-inlines.component.html',
  styleUrl: './markdown-inlines.component.scss'
})
export class MarkdownInlinesComponent {
  readonly content = input.required<MarkdownInline[]>()
}
