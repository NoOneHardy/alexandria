import {LiveAnnouncer} from '@angular/cdk/a11y'
import {effect, inject} from '@angular/core'
import type {FieldTree} from '@angular/forms/signals'
import {TYPING_PAUSE} from './typing-pause'

/**
 * Has the Title of a new Idea or Problem judged after a pause in typing, and
 * reads out that it is taken. Called in an injection context.
 */
export function watchTitle(
  field: FieldTree<string>,
  {
    settle,
    isTaken,
    takenMessage
  }: {
    settle: (title: string) => void
    isTaken: () => boolean
    takenMessage: string
  }
): void {
  const announcer = inject(LiveAnnouncer)
  effect((onCleanup) => {
    const title = field().value()
    const timer = setTimeout(() => {
      settle(title)
    }, TYPING_PAUSE)
    onCleanup(() => {
      clearTimeout(timer)
    })
  })
  // As a hint it would only be read out on the way back to the field.
  effect(() => {
    if (isTaken() && !field().touched()) void announcer.announce(takenMessage)
  })
}
