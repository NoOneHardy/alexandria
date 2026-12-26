import {NgTemplateOutlet} from '@angular/common'
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  contentChild,
  type ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  TemplateRef,
  viewChild
} from '@angular/core'
import {IconComponent} from '../../../shared/components/icon/icon.component'

/**
 * The button that opens a search for something to link, and the search in its
 * place: the content, given as an `ng-template`.
 */
@Component({
  selector: 'alx-link-picker',
  imports: [IconComponent, NgTemplateOutlet],
  templateUrl: './link-picker.component.html',
  styleUrl: './link-picker.component.scss'
})
export class LinkPickerComponent {
  private readonly injector = inject(Injector)
  readonly openLabel = input.required<string>()
  readonly searchLabel = input.required<string>()
  readonly closed = output()
  protected readonly search = contentChild.required(TemplateRef)
  private readonly opener = viewChild<ElementRef<HTMLElement>>('opener')
  private readonly searchArea = viewChild<ElementRef<HTMLElement>>('searchArea')
  protected readonly searching = signal(false)

  constructor() {
    // The matches below the field are to be seen too, also once they are loaded
    // or others are found.
    afterRenderEffect((onCleanup) => {
      const area = this.searchArea()?.nativeElement
      if (area === undefined) return
      const observer = new ResizeObserver(() => {
        area.scrollIntoView({block: 'nearest'})
      })
      observer.observe(area)
      onCleanup(() => {
        observer.disconnect()
      })
    })
  }

  close(): void {
    this.searching.set(false)
    this.closed.emit()
    this.focusOpener()
  }

  focusOpener(): void {
    afterNextRender(() => this.opener()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  protected open(): void {
    this.searching.set(true)
  }

  // Closes the search alone: the sheet around it listens for Escape too.
  protected closeOnEscape(event: Event): void {
    event.stopPropagation()
    this.close()
  }
}
