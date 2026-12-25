import {NgTemplateOutlet} from '@angular/common'
import {
  afterNextRender,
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
import {MatButton} from '@angular/material/button'
import {IconComponent} from '../../../shared/components/icon/icon.component'

/**
 * The button that opens a search for something to link, and the search in its
 * place: the content, given as an `ng-template`.
 */
@Component({
  selector: 'alx-link-picker',
  imports: [IconComponent, MatButton, NgTemplateOutlet],
  templateUrl: './link-picker.component.html',
  host: {class: 'alx-entries'}
})
export class LinkPickerComponent {
  private readonly injector = inject(Injector)
  readonly openLabel = input.required<string>()
  readonly searchLabel = input.required<string>()
  readonly closed = output()
  protected readonly search = contentChild.required(TemplateRef)
  private readonly opener = viewChild('opener', {read: MatButton})
  private readonly searchArea = viewChild<ElementRef<HTMLElement>>('searchArea')
  protected readonly searching = signal(false)

  close(): void {
    this.searching.set(false)
    this.closed.emit()
    this.focusOpener()
  }

  focusOpener(): void {
    afterNextRender(() => this.opener()?.focus(), {injector: this.injector})
  }

  protected open(): void {
    this.searching.set(true)
    // Room for the matches below the field, not only the field itself.
    afterNextRender(
      () => this.searchArea()?.nativeElement.scrollIntoView({block: 'start'}),
      {injector: this.injector}
    )
  }

  // Closes the search alone: the sheet around it listens for Escape too.
  protected closeOnEscape(event: Event): void {
    event.stopPropagation()
    this.close()
  }
}
