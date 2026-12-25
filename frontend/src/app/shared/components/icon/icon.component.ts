import {Component, input} from '@angular/core'
import type {IconName} from '../../models/icon-name'
import {ICON_PATHS} from './icon-paths'

/**
 * A small line icon in the colour of the text around it. It says nothing to
 * screen readers, so what it stands beside has to carry the meaning.
 */
@Component({
  selector: 'alx-icon',
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.scss',
  host: {'aria-hidden': 'true'}
})
export class IconComponent {
  readonly name = input.required<IconName>()
  /** How wide and high it is, in pixels. */
  readonly size = input(18)
  protected readonly paths = ICON_PATHS
}
