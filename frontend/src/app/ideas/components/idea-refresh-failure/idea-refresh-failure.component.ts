import {Component, output} from '@angular/core'
import {IconComponent} from '../../../shared/components/icon/icon.component'

/** Says that a change was saved but the Idea could not be read again. */
@Component({
  selector: 'alx-idea-refresh-failure',
  imports: [IconComponent],
  templateUrl: './idea-refresh-failure.component.html'
})
export class IdeaRefreshFailureComponent {
  readonly retried = output()
}
