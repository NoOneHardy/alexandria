import {HttpErrorResponse} from '@angular/common/http'
import {Injectable} from '@angular/core'
import type {OnceOnlyOutcome} from '../models/once-only-outcome'
import type {TitleTakenOutcome} from '../models/title-taken-outcome'

interface SaveSteps<Input, Saved> {
  send: (
    input: Input
  ) => Promise<{status: 'saved'; saved: Saved} | TitleTakenOutcome>
  /** Looks for what an input was saved as, to tell whether it was. */
  findSaved: (input: Input) => Promise<Saved | null>
  /** Called when something turns out to be saved although the answer was lost. */
  acknowledge: (saved: Saved) => void
}

interface OnceOnlySave<Input, Saved> {
  /** Throws when nothing was saved, or when that can't be found out. */
  save: (input: Input) => Promise<OnceOnlyOutcome<Saved> | TitleTakenOutcome>
  readLostTry: () => Input | null
  /** Takes over the lost try of a form that the end of the session closed. */
  resumeAfter: (lostTry: Input | null) => void
}

/**
 * Saves what a form adds, and never twice: when an answer was lost, it finds
 * out whether the try was saved before it sends anything again.
 */
@Injectable({providedIn: 'root'})
export class OnceOnlySaveService {
  /** For one form, which it remembers the lost try of. */
  create<Input, Saved>({
    send,
    findSaved,
    acknowledge
  }: SaveSteps<Input, Saved>): OnceOnlySave<Input, Saved> {
    // The last try whose answer was lost, so that nobody knows yet whether the
    // server saved it.
    let lostTry: Input | null = null

    const findLostTry = async (): Promise<Saved | null> =>
      lostTry === null ? null : findSaved(lostTry)

    function settleLostTry(saved: Saved, input: Input): OnceOnlyOutcome<Saved> {
      const unchanged = JSON.stringify(lostTry) === JSON.stringify(input)
      lostTry = null
      acknowledge(saved)
      return {status: unchanged ? 'saved' : 'saved-before-change', saved}
    }

    async function save(
      input: Input
    ): Promise<OnceOnlyOutcome<Saved> | TitleTakenOutcome> {
      const earlier = await findLostTry()
      if (earlier !== null) return settleLostTry(earlier, input)
      try {
        const outcome = await send(input)
        // The lost try may have reached the server after it was looked for.
        const late =
          outcome.status === 'title-taken' ? await findLostTry() : null
        return late === null ? outcome : settleLostTry(late, input)
      } catch (error) {
        if (wasRefused(error)) throw error
        lostTry = input
        const saved = await findLostTry()
        if (saved === null) throw error
        return settleLostTry(saved, input)
      }
    }

    return {
      save,
      readLostTry: () => lostTry,
      resumeAfter: (kept) => {
        lostTry = kept
      }
    }
  }
}

function wasRefused(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    error.status >= 400 &&
    error.status < 500
  )
}
