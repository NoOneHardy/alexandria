import {DestroyRef, DOCUMENT, inject, Injectable, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {fromEvent, merge} from 'rxjs'

/** Whether the main mouse button or a finger is held down, see `holdWhilePressed`. */
@Injectable({providedIn: 'root'})
export class PressService {
  private readonly document = inject(DOCUMENT)
  private readonly destroyRef = inject(DestroyRef)
  private readonly pressed = signal(false)
  readonly held = this.pressed.asReadonly()

  constructor() {
    // While capturing, because a handler may stop the event on its way up.
    const listen = (name: string) =>
      fromEvent<PointerEvent>(this.document, name, {capture: true}).pipe(
        takeUntilDestroyed(this.destroyRef)
      )
    listen('pointerdown').subscribe(({button}) => {
      // A context menu may swallow the release of the other buttons.
      if (button === 0) this.pressed.set(true)
    })
    merge(listen('pointerup'), listen('pointercancel')).subscribe(() => {
      // The click follows the release, and has to find its target first.
      setTimeout(() => {
        this.pressed.set(false)
      })
    })
  }
}
