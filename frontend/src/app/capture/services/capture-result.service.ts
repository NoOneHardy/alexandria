import {inject, Injectable} from '@angular/core'
import {Router} from '@angular/router'
import type {ChosenProblem} from '@alexandria/common/chosen-problem-schema'
import type {ChosenLink} from '@alexandria/common/chosen-link-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Message} from '../../shared/models/message'
import {CaptureForProblemService} from '../../shared/services/capture-for-problem.service'
import {MessageService} from '../../shared/services/message.service'
import {SessionService} from '../../shared/services/session.service'
import {SheetService} from '../../shared/services/sheet.service'
import {CaptureSeriesService} from './capture-series.service'
import {describeAddedProblems} from './describe-added-problems'
import {IdeaLinkingService} from './idea-linking.service'
import {quoteTitles} from './quote-titles'

interface CaptureResult {
  idea: Idea
  /** The Links that were chosen, and those of them that weren't saved. */
  links: readonly ChosenLink[]
  missing: readonly ChosenLink[]
  /** The new Problems that were added with it. */
  addedProblemTitles: readonly string[]
  /** The Problem it was captured for. */
  forProblem: ChosenProblem | null
  /** The IDs of the Ideas captured in a row before this one. */
  capturedBefore: readonly string[]
}

/** Says how capturing went once the form is closed, and offers the ways on. */
@Injectable({providedIn: 'root'})
export class CaptureResultService {
  private readonly linking = inject(IdeaLinkingService)
  private readonly captureForProblem = inject(CaptureForProblemService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly series = inject(CaptureSeriesService)
  private readonly session = inject(SessionService)
  private readonly sheets = inject(SheetService)

  // Another form may be open by the time there is something to say.
  async say(message: Message): Promise<void> {
    await this.sheets.waitUntilClosed()
    await this.messages.showAfterNavigation(message)
  }

  async sayCaptured(result: CaptureResult): Promise<void> {
    const {idea, links, missing, addedProblemTitles} = result
    if (missing.length > 0) {
      await this.sayNotLinked(result)
      return
    }
    const place = idea.stage === null ? 'outside the Lifecycle' : 'as a Spark'
    await this.say({
      text: `“${idea.title}” is captured ${place}${describeLinks(links.length)}${describeAddedProblems('and', addedProblemTitles)}`,
      actions: this.listWaysOn(result)
    })
  }

  private async sayNotLinked(result: CaptureResult): Promise<void> {
    const {idea, missing} = result
    const titles = missing.map(({linkedIdea}) => linkedIdea.title)
    const text = `“${idea.title}” is captured, but not linked to ${quoteTitles(titles)}`
    if (this.session.account() === null) {
      this.messages.keepForAfterLogin(text)
      return
    }
    await this.say({
      text,
      stays: true,
      actions: [
        {
          label: 'Try to link again',
          run: () => {
            void this.linkAgain(result)
          }
        },
        this.offerToOpen(idea)
      ]
    })
  }

  private async linkAgain(result: CaptureResult): Promise<void> {
    const {idea, missing} = result
    this.messages.show({text: `Linking “${idea.title}” …`, stays: true})
    const stillMissing = await this.linking.addLinks(idea, missing)
    if (stillMissing.length > 0) {
      await this.sayNotLinked({...result, missing: stillMissing})
      return
    }
    await this.say({
      text: `“${idea.title}” is linked`,
      actions: this.listWaysOn(result)
    })
  }

  private listWaysOn({
    idea,
    forProblem,
    capturedBefore
  }: CaptureResult): NonNullable<Message['actions']> {
    return [
      this.offerToOpen(idea),
      {
        label:
          forProblem === null
            ? 'Capture another'
            : 'Capture another for this Problem',
        run: () => {
          this.series.continueWith([idea.id, ...capturedBefore])
          if (forProblem === null) void this.sheets.open('capture')
          else void this.captureForProblem.open(forProblem)
        }
      }
    ]
  }

  private offerToOpen({id}: Idea): NonNullable<Message['actions']>[number] {
    return {
      label: 'Open the Idea',
      run: () => {
        void this.router.navigate(['/ideas', id])
      }
    }
  }
}

function describeLinks(count: number): string {
  if (count === 0) return ''
  return count === 1 ? ' with 1 Link' : ` with ${String(count)} Links`
}
