import {DOCUMENT, inject, Injectable} from '@angular/core'
import {Router} from '@angular/router'

@Injectable({providedIn: 'root'})
export class PageFocusService {
  private readonly document = inject(DOCUMENT)
  private readonly router = inject(Router)

  /**
   * Moves the focus into the new page after a page change. The first page
   * load, the browser's Back and Forward, and a focus that outlived the
   * change, such as one on the main navigation, are left alone.
   */
  moveAfterPageChange(target: HTMLElement): void {
    if (this.wasPageOpenedInApp() && this.isFocusAround(target)) target.focus()
  }

  // An outlet that is rendered late activates its page after the navigation
  // has ended, any other one while it still runs.
  private wasPageOpenedInApp(): boolean {
    const navigation =
      this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation()
    if (!navigation?.previousNavigation) return false
    // Focusing would scroll away from where the browser returns to on Back.
    return navigation.trigger !== 'popstate'
  }

  // A removed element leaves the focus to the body, and the shell may have
  // moved it on to <main>.
  private isFocusAround(target: HTMLElement): boolean {
    return this.document.activeElement?.contains(target) ?? true
  }
}
