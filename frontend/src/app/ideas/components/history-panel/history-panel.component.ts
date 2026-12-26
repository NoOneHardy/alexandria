import {DIALOG_DATA, DialogRef} from '@angular/cdk/dialog'
import {
  Component,
  computed,
  type ElementRef,
  inject,
  linkedSignal,
  type Signal,
  signal,
  viewChildren
} from '@angular/core'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {SessionService} from '../../../shared/services/session.service'
import type {ContributorChoice} from '../../models/contributor-choice'
import {ContributionDetailsPipe} from '../../pipes/contribution-details.pipe'
import {ContributionLinePipe} from '../../pipes/contribution-line.pipe'
import {ContributorNamePipe} from '../../pipes/contributor-name.pipe'
import {DayLabelPipe} from '../../../shared/pipes/day-label.pipe'
import {listHistory} from '../../services/list-history'
import {pageEntries} from '../../services/page-entries'
import {ContributionOriginComponent} from '../contribution-origin/contribution-origin.component'
import {HISTORY_TITLE_ID} from './history-title-id'

const PAGE_SIZE = 25
const CONTRIBUTOR_CHOICES: {value: ContributorChoice; label: string}[] = [
  {value: 'everyone', label: 'Everyone'},
  {value: 'you', label: 'You'},
  {value: 'agents', label: 'Agents'}
]

interface HistoryEntry {
  change: Contribution
  number: number
}

/** Every change to an Idea except its Notes, in a panel over the page. */
@Component({
  selector: 'alx-history-panel',
  imports: [
    ContributionDetailsPipe,
    ContributionLinePipe,
    ContributionOriginComponent,
    ContributorNamePipe,
    IconComponent
  ],
  templateUrl: './history-panel.component.html',
  styleUrl: './history-panel.component.scss'
})
export class HistoryPanelComponent {
  // A signal, so that a change still being saved when the panel opens shows
  // up in it.
  protected readonly contributions = inject<Signal<Contribution[]>>(DIALOG_DATA)
  private readonly dayLabel = new DayLabelPipe()
  private readonly entries = viewChildren<ElementRef<HTMLElement>>('entry')
  protected readonly panel = inject(DialogRef)
  protected readonly titleId = HISTORY_TITLE_ID
  protected readonly reader = inject(SessionService).account
  protected readonly contributor = signal<ContributorChoice>('everyone')
  // Changes are only ever added, so counted from the oldest one each keeps its
  // number, and with it what the person has opened in it.
  private readonly history = computed(() =>
    listHistory(this.contributions()).map((change, index, history) => ({
      change,
      number: history.length - index
    }))
  )
  /** Only those that have something to show; none unless they tell apart. */
  protected readonly contributorChoices = computed(() => {
    const history = this.history()
    if (!history.some(isByAgent) || history.every(isByAgent)) return []
    return history.some((entry) => this.isByReader(entry))
      ? CONTRIBUTOR_CHOICES
      : CONTRIBUTOR_CHOICES.filter(({value}) => value !== 'you')
  })
  private readonly matchingChanges = computed(() => {
    switch (this.contributor()) {
      case 'everyone':
        return this.history()
      case 'you':
        return this.history().filter((entry) => this.isByReader(entry))
      case 'agents':
        return this.history().filter(isByAgent)
    }
  })
  private readonly pages = pageEntries(
    this.matchingChanges,
    this.entries,
    // Another choice starts with the newest changes again.
    linkedSignal({
      source: this.contributor,
      computation: () => PAGE_SIZE
    }),
    PAGE_SIZE
  )
  protected readonly nextCount = this.pages.nextCount
  protected readonly showOlder = this.pages.showOlder
  protected readonly days = computed(() => {
    const days: {label: string; entries: HistoryEntry[]}[] = []
    for (const entry of this.pages.shownEntries()) {
      const {createdAt} = entry.change
      const label =
        createdAt === null
          ? 'Without a date'
          : this.dayLabel.transform(createdAt)
      const latest = days.at(-1)
      if (latest?.label === label) latest.entries.push(entry)
      else days.push({label, entries: [entry]})
    }
    return days
  })

  private isByReader(entry: HistoryEntry): boolean {
    return !isByAgent(entry) && entry.change.accountId === this.reader()?.id
  }
}

function isByAgent({change}: HistoryEntry): boolean {
  return change.agentName !== null
}
