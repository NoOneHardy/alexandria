import {inject, Injectable} from '@angular/core'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {countNoun} from '../../shared/services/count-noun'
import {SessionService} from '../../shared/services/session.service'
import type {ChangedIdea} from '../models/changed-idea'
import type {IdeaChanges} from '../models/idea-changes'
import {ContributionLinePipe} from '../pipes/contribution-line.pipe'
import {ContributionSummaryPipe} from '../pipes/contribution-summary.pipe'
import {ContributorNamePipe} from '../pipes/contributor-name.pipe'

const SHOWN_CHANGES_MAX = 3
const CHANGE_MAX_LENGTH = 140

/** Says what others changed on an Idea while someone had it open. */
@Injectable({providedIn: 'root'})
export class IdeaChangesService {
  private readonly session = inject(SessionService)
  private readonly contributionSummary = new ContributionSummaryPipe()
  private readonly contributionLine = new ContributionLinePipe()
  private readonly contributorName = new ContributorNamePipe()

  // Contributions are only ever added, so those after the ones shown are what
  // changed.
  describe(shown: Idea, changed: Idea): IdeaChanges {
    const added = changed.contributions
      .slice(shown.contributions.length)
      .reverse()
    const [newest] = added
    if (newest === undefined || added.length > 1) {
      return {onlyChange: null, changes: this.listChanges(added)}
    }
    // The line of a move is too short for a sentence.
    const line = (
      newest.kind === contributionKindSchema.enum['stage-changed']
        ? this.contributionSummary
        : this.contributionLine
    ).transform(newest)
    return {
      onlyChange: `${this.nameContributor(newest)} ${line.charAt(0).toLowerCase()}${line.slice(1)}`,
      changes: []
    }
  }

  /** Those of the Ideas shown that have a new version, with what changed. */
  listChangedIdeas(
    shownIdeas: readonly Idea[],
    currentIdeas: readonly Idea[]
  ): ChangedIdea[] {
    return shownIdeas.flatMap((shown) => {
      const now = currentIdeas.find(({id}) => id === shown.id)
      return now === undefined || now.version === shown.version
        ? []
        : [{title: now.title, ...this.describe(shown, now)}]
    })
  }

  private nameContributor(contribution: Contribution): string {
    return (
      contribution.agentName ??
      this.contributorName.transform(contribution, this.session.account())
    )
  }

  private listChanges(added: Contribution[]): string[] {
    const changes = added.slice(0, SHOWN_CHANGES_MAX).map((contribution) => {
      const summary = this.contributionSummary.transform(contribution)
      const shortened =
        summary.length > CHANGE_MAX_LENGTH
          ? `${summary.slice(0, CHANGE_MAX_LENGTH)} …`
          : summary
      return `${this.nameContributor(contribution)}: ${shortened}`
    })
    const left = countNoun(added.length - changes.length, 'more change')
    return left === null ? changes : [...changes, `and ${left}`]
  }
}
