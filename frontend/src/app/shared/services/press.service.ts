import {
  DestroyRef,
  DOCUMENT,
  inject,
  Injectable,
  signal,
  untracked
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {
  dematerialize,
  first,
  fromEvent,
  map,
  materialize,
  merge,
  mergeMap,
  type Observable,
  of,
  Subject,
  timer
} from 'rxjs'

// Whoever drags the Village or selects a text doesn't wait for longer.
const LONGEST_HOLD_MS = 1_000
// A finger's click comes some time after its release, and after a long touch
// not at all.
const TOUCH_CLICK_WAIT_MS = 400

/**
 * Whether the main mouse button or a finger is held down. What changes the page
 * during a press could move a button away from under the pointer, and the press
 * would be lost: answers of the server wait here, and what a press itself
 * changes goes through `holdWhilePressed`.
 */
@Injectable({providedIn: 'root'})
export class PressService {
  private readonly document = inject(DOCUMENT)
  private readonly destroyRef = inject(DestroyRef)
  private readonly pressed = signal(false)
  private readonly released = new Subject<void>()
  private releaseTimer: ReturnType<typeof setTimeout> | undefined
  readonly held = this.pressed.asReadonly()

  constructor() {
    // While capturing, because a handler may stop the event on its way up.
    const listen = (name: string) =>
      fromEvent<PointerEvent>(this.document, name, {capture: true}).pipe(
        takeUntilDestroyed(this.destroyRef)
      )
    listen('pointerdown').subscribe(({button}) => {
      // A context menu may swallow the release of the other buttons.
      if (button !== 0) return
      clearTimeout(this.releaseTimer)
      this.pressed.set(true)
    })
    listen('pointerup').subscribe(({pointerType}) => {
      this.releaseIn(pointerType === 'touch' ? TOUCH_CLICK_WAIT_MS : 0)
    })
    merge(listen('pointercancel'), listen('click')).subscribe(() => {
      this.releaseIn(0)
    })
  }

  /** Passes an answer or a failure on once no press is held. */
  holdAnswer<T>(answer: Observable<T>): Observable<T> {
    return answer.pipe(
      materialize(),
      mergeMap((event) => this.waitForRelease().pipe(map(() => event))),
      dematerialize()
    )
  }

  // The click has to find its target first, so it is never at once.
  private releaseIn(delay: number): void {
    if (!this.held()) return
    clearTimeout(this.releaseTimer)
    this.releaseTimer = setTimeout(() => {
      this.pressed.set(false)
      this.released.next()
    }, delay)
  }

  private waitForRelease(): Observable<unknown> {
    // An effect that sends a request must not run again with every press.
    return untracked(this.held)
      ? merge(this.released, timer(LONGEST_HOLD_MS)).pipe(first())
      : of(undefined)
  }
}
