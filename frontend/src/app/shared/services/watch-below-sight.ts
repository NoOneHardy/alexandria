import {
  afterRenderEffect,
  DOCUMENT,
  inject,
  type Signal,
  signal
} from '@angular/core'

const ENOUGH_IN_SIGHT = 0.6

/**
 * Whether an element is below the visible part of the form that scrolls it.
 * Called in an injection context.
 */
export function watchBelowSight(
  watched: Signal<HTMLElement | undefined>,
  scrollArea: Signal<HTMLElement>
): Signal<boolean> {
  const document = inject(DOCUMENT)
  const belowSight = signal(false)
  const isBelowSight = ({
    intersectionRatio,
    boundingClientRect
  }: IntersectionObserverEntry): boolean =>
    intersectionRatio < ENOUGH_IN_SIGHT &&
    boundingClientRect.bottom > scrollArea().getBoundingClientRect().top

  afterRenderEffect((onCleanup) => {
    const element = watched()
    if (element === undefined) {
      belowSight.set(false)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)
        if (entry !== undefined) belowSight.set(isBelowSight(entry))
      },
      {root: document, threshold: [0, ENOUGH_IN_SIGHT, 1]}
    )
    observer.observe(element)
    onCleanup(() => {
      observer.disconnect()
    })
  })
  return belowSight.asReadonly()
}
