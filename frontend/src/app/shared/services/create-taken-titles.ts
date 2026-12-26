import {signal} from '@angular/core'
import {isSameTitle} from '@alexandria/common/is-same-title'

interface Titled {
  id: string
  title: string
}

interface TakenTitles<Holder> {
  /** From now on this Title is judged, until it changes. */
  settle: (title: string) => void
  rememberRefusal: (title: string, holderId: string) => void
  /** What is known here to have the Title. */
  findHolder: (title: string) => Holder | null
  /** The same, or what the server said has it. */
  findHolderId: (title: string) => string | null
}

/**
 * Knows whether something else already has the Title of one form, and what.
 * Until the others are loaded, only the server notices a taken Title.
 */
export function createTakenTitles<Holder extends Titled>(
  listOthers: () => readonly Holder[]
): TakenTitles<Holder> {
  // The Title as it was when the person last paused or left the field.
  const settledTitle = signal('')
  // What the server refused, which the others known here may not explain.
  const refusal = signal<{title: string; holderId: string} | null>(null)

  function findHolder(title: string): Holder | null {
    if (title !== settledTitle()) return null
    return listOthers().find((other) => isSameTitle(other.title, title)) ?? null
  }

  return {
    settle: (title) => {
      settledTitle.set(title)
    },
    rememberRefusal: (title, holderId) => {
      refusal.set({title, holderId})
    },
    findHolder,
    findHolderId: (title) => {
      const known = findHolder(title)
      if (known !== null) return known.id
      const refused = refusal()
      return refused !== null && isSameTitle(refused.title, title)
        ? refused.holderId
        : null
    }
  }
}
