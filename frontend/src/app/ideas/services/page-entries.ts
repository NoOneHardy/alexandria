import {
  afterNextRender,
  computed,
  type ElementRef,
  inject,
  Injector,
  type Signal,
  type WritableSignal
} from '@angular/core'

interface EntryPages<Entry> {
  shownEntries: Signal<Entry[]>
  /** How many more `showOlder` brings; none are left when it is 0. */
  nextCount: Signal<number>
  showOlder: () => void
}

/**
 * Shows the newest entries of a list and brings older ones a page at a time.
 * `elements` are what the shown entries are drawn as, in the same order.
 */
export function pageEntries<Entry>(
  entries: Signal<Entry[]>,
  elements: Signal<readonly ElementRef<HTMLElement>[]>,
  shownCount: WritableSignal<number>,
  pageSize: number
): EntryPages<Entry> {
  const injector = inject(Injector)
  return {
    shownEntries: computed(() => entries().slice(0, shownCount())),
    nextCount: computed(() =>
      Math.max(0, Math.min(pageSize, entries().length - shownCount()))
    ),
    // The button moves down or leaves, so the focus goes on to the first entry
    // it brought.
    showOlder: () => {
      const firstOlder = shownCount()
      shownCount.update((count) => count + pageSize)
      afterNextRender(() => elements()[firstOlder]?.nativeElement.focus(), {
        injector
      })
    }
  }
}
