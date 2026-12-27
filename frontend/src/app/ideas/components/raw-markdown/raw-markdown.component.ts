import {Component, type ElementRef, input, viewChild} from '@angular/core'

/** A Hand-off Brief as Markdown, to be copied by hand where the browser refuses. */
@Component({
  selector: 'alx-raw-markdown',
  templateUrl: './raw-markdown.component.html',
  styleUrl: './raw-markdown.component.scss'
})
export class RawMarkdownComponent {
  readonly markdown = input.required<string>()
  private readonly text = viewChild.required<ElementRef<HTMLPreElement>>('text')

  /** Leaves only the copying itself to the person. */
  select(): void {
    const element = this.text().nativeElement
    element.focus()
    element.ownerDocument.getSelection()?.selectAllChildren(element)
  }
}
