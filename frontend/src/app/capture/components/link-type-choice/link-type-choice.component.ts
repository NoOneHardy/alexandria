import {booleanAttribute, Component, input, output} from '@angular/core'
import {LINK_RELATIONSHIP_LABELS} from '@alexandria/common/link-relationship-labels'
import {
  type LinkType,
  linkTypeSchema
} from '@alexandria/common/link-type-schema'

const LINK_TYPE_HINTS: Record<LinkType, string> = {
  'builds-on': 'Your Idea needs this one',
  'alternative-to': 'One of the two is enough',
  'conflicts-with': 'They can’t both hold'
}

/**
 * The kinds of Link from a new Idea to another one. Buttons rather than radio
 * buttons, because none is preselected and pressing the chosen one takes the
 * Link back.
 */
@Component({
  selector: 'alx-link-type-choice',
  templateUrl: './link-type-choice.component.html',
  styleUrl: './link-type-choice.component.scss',
  host: {
    role: 'group',
    '[class.compact]': 'compact()',
    '[attr.aria-label]': "'Your new Idea and ' + linkedTitle()"
  }
})
export class LinkTypeChoiceComponent {
  readonly linkedTitle = input.required<string>()
  readonly chosen = input.required<LinkType | null>()
  /** Inside a search, where the choices stand in one of its rows. */
  readonly compact = input(false, {transform: booleanAttribute})
  readonly pressed = output<LinkType>()
  protected readonly types = linkTypeSchema.options
  protected readonly labels = LINK_RELATIONSHIP_LABELS
  protected readonly hints = LINK_TYPE_HINTS
}
