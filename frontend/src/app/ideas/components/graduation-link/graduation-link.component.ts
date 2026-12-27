import {Component, computed, input} from '@angular/core'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {LinkHostPipe} from '../../pipes/link-host.pipe'

const SHOWN_PATH_MAX_LENGTH = 38
const SHORTENED_PATH_LENGTH = 30
const PATH_END_LENGTH = 4
const linkHost = new LinkHostPipe()

/**
 * The link to where the work on an Idea continues, with its host in front and a
 * long path shortened, or `full` as it is saved.
 */
@Component({
  selector: 'alx-graduation-link',
  imports: [IconComponent],
  templateUrl: './graduation-link.component.html',
  styleUrl: './graduation-link.component.scss'
})
export class GraduationLinkComponent {
  readonly link = input.required<string>()
  readonly full = input(false)
  // The host stands before it and is never shortened: it says where the link
  // leads.
  protected readonly shownPath = computed(() => {
    const {pathname, search, hash} = new URL(this.link())
    const path = `${pathname}${search}${hash}`
    if (path === '/') return ''
    return path.length > SHOWN_PATH_MAX_LENGTH
      ? `${path.slice(0, SHORTENED_PATH_LENGTH)} …`
      : path
  })
  // In full, the link starts with its protocol, so nothing stands before it.
  protected readonly host = computed(() =>
    this.full() ? '' : linkHost.transform(this.link())
  )
  private readonly shownText = computed(() =>
    this.full() ? this.link() : this.shownPath()
  )
  protected readonly start = computed(() =>
    this.shownText().slice(0, -PATH_END_LENGTH)
  )
  protected readonly end = computed(() =>
    this.shownText().slice(-PATH_END_LENGTH)
  )
}
