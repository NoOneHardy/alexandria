import {formatDate} from '@angular/common'
import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  viewChild
} from '@angular/core'
import {FormField, form, max, min} from '@angular/forms/signals'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {DAY_MS} from '../../../shared/services/day-ms'
import type {VillageTimeline} from '../../models/village-timeline'
import {findPastDay} from '../../services/find-past-day'
import {listTimelineMonths} from '../../services/list-timeline-months'

const WHOLE_REPLAY_MS = 13_000
const REPLAY_STEP_MS = 70

/** Shows the Village on any day since its first change, or replays them all. */
@Component({
  selector: 'alx-village-timeline',
  imports: [FormField, IconComponent],
  templateUrl: './village-timeline.component.html',
  styleUrl: './village-timeline.component.scss',
  host: {role: 'region', 'aria-label': 'The Village over time'}
})
export class VillageTimelineComponent {
  readonly timeline = input.required<VillageTimeline>()
  /** The day in the past that is shown, or null for today. */
  readonly day = model.required<number | null>()
  /** Whether a pin is shown, which the timeline then explains. */
  readonly explainsPin = input.required<boolean>()
  private readonly slider =
    viewChild.required<ElementRef<HTMLInputElement>>('slider')
  private readonly replay = signal<ReturnType<typeof setInterval> | null>(null)
  protected readonly isPlaying = computed(() => this.replay() !== null)
  protected readonly shownDay = computed(
    () => this.day() ?? this.timeline().today
  )
  protected readonly dayField = form(
    linkedSignal(() => this.shownDay()),
    (day) => {
      min(day, () => this.timeline().firstDay)
      max(day, () => this.timeline().today)
    }
  )
  protected readonly dateLabel = computed(() => {
    const day = this.day()
    return day === null ? 'Today' : formatDay(day, 'd MMMM y')
  })
  protected readonly lastChange = computed(() =>
    describeLastChange(this.timeline(), this.shownDay())
  )
  protected readonly changeDots = computed(() => {
    const days = new Set(this.timeline().changes.map(({day}) => day))
    return [...days].map((day) => this.measureShare(day))
  })
  protected readonly months = computed(() => {
    const {firstDay, today} = this.timeline()
    return listTimelineMonths(firstDay, today).map(({day, label}) => ({
      label,
      share: this.measureShare(day)
    }))
  })

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.pause()
    })
  }

  protected playOrPause(): void {
    if (this.isPlaying()) this.pause()
    else this.play()
  }

  protected goTo(day: number): void {
    this.pause()
    this.show(day)
  }

  protected goBackToToday(): void {
    this.goTo(this.timeline().today)
    // The button leaves with the past.
    this.slider().nativeElement.focus()
  }

  private play(): void {
    const {firstDay, today} = this.timeline()
    const startDay = this.day() ?? firstDay
    const startedAt = performance.now()
    let playedDay = startDay
    this.show(startDay)
    this.replay.set(
      setInterval(() => {
        // Something else has chosen a day, such as an Idea captured meanwhile.
        if (this.day() !== playedDay) {
          this.pause()
          return
        }
        const share = (performance.now() - startedAt) / WHOLE_REPLAY_MS
        playedDay = Math.floor(startDay + share * (today - firstDay))
        this.show(playedDay)
        if (playedDay >= today) this.pause()
      }, REPLAY_STEP_MS)
    )
  }

  private pause(): void {
    const replay = this.replay()
    if (replay !== null) clearInterval(replay)
    this.replay.set(null)
  }

  private show(day: number): void {
    this.day.set(findPastDay(day, this.timeline()))
  }

  private measureShare(day: number): number {
    const {firstDay, today} = this.timeline()
    return (day - firstDay) / (today - firstDay)
  }
}

function describeLastChange(
  {changes}: VillageTimeline,
  shownDay: number
): string {
  const last = changes.findLast(({day}) => day <= shownDay)
  if (last === undefined) return ''
  const others = changes.filter(({day}) => day === last.day).length - 1
  const text =
    others > 0 ? `${last.text} and ${String(others)} more` : last.text
  if (last.day === shownDay) return text
  const isSameYear = formatDay(last.day, 'y') === formatDay(shownDay, 'y')
  return `Last: ${text}, ${formatDay(last.day, isSameYear ? 'd MMMM' : 'd MMMM y')}`
}

function formatDay(day: number, format: string): string {
  return formatDate(day * DAY_MS, format, 'en-US', 'UTC')
}
