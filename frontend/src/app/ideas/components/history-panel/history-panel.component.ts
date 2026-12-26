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
import {form, FormField} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {
  MatButtonToggle,
  MatButtonToggleGroup
} from '@angular/material/button-toggle'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {LongTextComponent} from '../../../shared/components/long-text/long-text.component'
import type {ContributorChoice} from '../../models/contributor-choice'
import {ContributionLinePipe} from '../../pipes/contribution-line.pipe'
import {ContributionSummaryPipe} from '../../pipes/contribution-summary.pipe'
import {DayLabelPipe} from '../../pipes/day-label.pipe'
import {listHistory} from '../../services/list-history'
import {pageEntries} from '../../services/page-entries'
import {ContributionOriginComponent} from '../contribution-origin/contribution-origin.component'
import {HISTORY_TITLE_ID} from './history-title-id'

const PAGE_SIZE = 25

interface HistoryEntry {
  change: Contribution
  number: number
}

/** Every change to an Idea except its Notes, in a panel over the page. */
@Component({
  selector: 'alx-history-panel',
  imports: [
    ContributionLinePipe,
    ContributionSummaryPipe,
    ContributionOriginComponent,
    FormField,
    IconComponent,
    LongTextComponent,
    MatButton,
    MatButtonToggle,
    MatButtonToggleGroup
  ],
  templateUrl: './history-panel.component.html',
  styleUrl: './history-panel.component.scss'
})
export class HistoryPanelComponent {
  // A signal, so that a change still being saved when the panel opens shows
  // up in it.
  private readonly contributions = inject<Signal<Contribution[]>>(DIALOG_DATA)
  private readonly dayLabel = new DayLabelPipe()
  private readonly entries = viewChildren<ElementRef<HTMLElement>>('entry')
  protected readonly panel = inject(DialogRef)
  protected readonly titleId = HISTORY_TITLE_ID
  protected readonly filterForm = form(
    signal<{contributor: ContributorChoice}>({contributor: 'everyone'})
  )
  // Changes are only ever added, so counted from the oldest one each keeps its
  // number, and with it what the person has opened in it.
  private readonly history = computed(() =>
    listHistory(this.contributions()).map((change, index, history) => ({
      change,
      number: history.length - index
    }))
  )
  protected readonly hasPeopleAndAgents = computed(() => {
    const history = this.history()
    return history.some(isByAgent) && !history.every(isByAgent)
  })
  private readonly matchingChanges = computed(() => {
    const contributor = this.filterForm.contributor().value()
    return contributor === 'everyone'
      ? this.history()
      : this.history().filter(
          (entry) => isByAgent(entry) === (contributor === 'agents')
        )
  })
  private readonly pages = pageEntries(
    this.matchingChanges,
    this.entries,
    // Another choice starts with the newest changes again.
    linkedSignal({
      source: () => this.filterForm.contributor().value(),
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
}

function isByAgent({change}: HistoryEntry): boolean {
  return change.agentName !== null
}
