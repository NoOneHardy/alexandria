import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  input,
  signal,
  viewChild
} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {CopyButtonComponent} from '../../../shared/components/copy-button/copy-button.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {CopyOutcome} from '../../../shared/models/copy-outcome'
import {RawMarkdownComponent} from '../raw-markdown/raw-markdown.component'
import {GraduationLinkComponent} from '../graduation-link/graduation-link.component'

/**
 * What the card of the start page shows once its Idea Graduated: the link, and
 * the Hand-off Brief to take along.
 */
@Component({
  selector: 'alx-graduated-result',
  imports: [
    CopyButtonComponent,
    GraduationLinkComponent,
    IconComponent,
    RawMarkdownComponent,
    RouterLink
  ],
  templateUrl: './graduated-result.component.html',
  styleUrl: './graduated-result.component.scss'
})
export class GraduatedResultComponent {
  readonly idea = input.required<Idea>()
  private readonly injector = inject(Injector)
  private readonly rawMarkdown = viewChild(RawMarkdownComponent)
  protected readonly markdown = computed(() => this.idea().handOffBrief ?? '')
  protected readonly copyBlocked = signal(false)

  // Without the clipboard, the person can still copy the selected Markdown.
  protected showCopyOutcome(outcome: CopyOutcome): void {
    this.copyBlocked.set(outcome === 'failed')
    if (outcome === 'copied') return
    afterNextRender(() => this.rawMarkdown()?.select(), {
      injector: this.injector
    })
  }
}
