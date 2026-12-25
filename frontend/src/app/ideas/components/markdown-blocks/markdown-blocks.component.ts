import {Component, input} from '@angular/core'
import {MAX_HEADING_DEPTH} from '@alexandria/common/max-heading-depth'
import type {MarkdownBlock} from '../../models/markdown-block'
import {MarkdownInlinesComponent} from '../markdown-inlines/markdown-inlines.component'

/** A Markdown document, or the part of it inside a list or a quote. */
@Component({
  selector: 'alx-markdown-blocks',
  imports: [MarkdownInlinesComponent],
  templateUrl: './markdown-blocks.component.html',
  styleUrl: './markdown-blocks.component.scss'
})
export class MarkdownBlocksComponent {
  readonly blocks = input.required<MarkdownBlock[]>()
  /** How many levels lower its headings stand on the page than in the document. */
  readonly headingShift = input.required<number>()

  protected findPageLevel(level: number): number {
    return Math.min(level + this.headingShift(), MAX_HEADING_DEPTH)
  }
}
