import {inject, Injectable} from '@angular/core'
import {Router} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import type {Message} from '../../shared/models/message'
import {MessageService} from '../../shared/services/message.service'
import {SheetService} from '../../shared/services/sheet.service'

/** Says how adding a Problem went once the form is closed, and offers the ways on. */
@Injectable({providedIn: 'root'})
export class AddingResultService {
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly sheets = inject(SheetService)

  // Another form may be open by the time there is something to say.
  async say(message: Message): Promise<void> {
    await this.sheets.waitUntilClosed()
    await this.messages.showAfterNavigation(message)
  }

  sayAdded({id, title}: Problem): Promise<void> {
    return this.say({
      text: `“${title}” is added`,
      actions: [
        {
          label: 'Open the Problem',
          run: () => {
            void this.router.navigate(['/problems', id])
          }
        },
        {
          label: 'Add another',
          run: () => {
            void this.sheets.open('add-problem')
          }
        }
      ]
    })
  }
}
