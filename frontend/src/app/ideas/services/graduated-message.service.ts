import {inject, Injectable} from '@angular/core'
import {Router} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {CopyService} from '../../shared/services/copy.service'
import {IdeaListViewService} from '../../shared/services/idea-list-view.service'
import {MessageService} from '../../shared/services/message.service'
import {ScreenSizeService} from '../../shared/services/screen-size.service'
import {NeedsYouService} from './needs-you.service'

/**
 * The message on the page of an Idea that just Graduated, with what the person
 * may want next: the Hand-off Brief and the next Idea that needs them.
 */
@Injectable({providedIn: 'root'})
export class GraduatedMessageService {
  private readonly messages = inject(MessageService)
  private readonly needsYou = inject(NeedsYouService)
  private readonly listView = inject(IdeaListViewService)
  private readonly copyService = inject(CopyService)
  private readonly router = inject(Router)
  private readonly onPhone = inject(ScreenSizeService).onPhone

  /** Shows nothing once `findShown` no longer finds the Idea on the screen. */
  async show(findShown: () => Idea | null): Promise<void> {
    await this.needsYou.loadProposals()
    const idea = findShown()
    if (idea === null) return
    const next = this.needsYou
      .entries()
      .find(({ideaIds}) => !ideaIds.includes(idea.id))
    const copy = {
      label: 'Copy as Markdown',
      run: () => {
        this.copyHandOffBrief(idea)
      }
    }
    const goOn = {
      label: 'Next Idea',
      run: () => {
        if (next !== undefined) this.goOnWith(next.key)
      }
    }
    const actions = [
      // On the phone the button below the Hand-off Brief is close enough.
      ...(this.onPhone() ? [] : [copy]),
      ...(next === undefined ? [] : [goOn])
    ]
    this.messages.show({
      text: 'Graduated',
      ...(actions.length === 0 ? {} : {actions})
    })
  }

  private copyHandOffBrief({handOffBrief}: Idea): void {
    this.messages.show({
      text:
        this.copyService.copy(handOffBrief ?? '') === 'copied'
          ? 'Copied as Markdown'
          : 'Copying is blocked. Use “Show the Markdown” below.'
    })
  }

  private goOnWith(needsYouKey: string): void {
    this.needsYou.leadWith(needsYouKey)
    // The card that leads the list is hidden while it is searched or filtered.
    this.listView.clearSearchAndFilters()
    this.listView.rememberScrollPosition(0)
    void this.router.navigate(['/ideas'])
  }
}
