import {DOCUMENT} from '@angular/common'
import {afterNextRender, inject, Injectable, Injector} from '@angular/core'

/**
 * What was pressed often leaves with what it did, and the focus with it. This
 * moves the focus on, unless the person has already put it somewhere else.
 */
@Injectable({providedIn: 'root'})
export class LostFocusService {
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)

  moveTo(findTarget: () => HTMLElement | undefined): void {
    afterNextRender(
      () => {
        if (this.document.activeElement === this.document.body) {
          findTarget()?.focus()
        }
      },
      {injector: this.injector}
    )
  }
}
