import {Location} from '@angular/common'
import {inject, Injectable} from '@angular/core'
import {NavigationEnd, PRIMARY_OUTLET, Router} from '@angular/router'
import {filter, firstValueFrom} from 'rxjs'
import type {SheetName} from '../models/sheet-name'
import {SHEET_OUTLET} from './sheet-outlet'

/**
 * Opens and closes the sheets for short tasks. A sheet has an address of its
 * own beside that of the screen it covers, `/problems(sheet:capture)`, so the
 * screen stays as it is, and the browser's Back closes the sheet.
 */
@Injectable({providedIn: 'root'})
export class SheetService {
  private readonly router = inject(Router)
  private readonly location = inject(Location)
  private closing: Promise<void> | null = null
  private focusTarget: HTMLElement | null = null

  async open(sheet: SheetName): Promise<void> {
    await this.router.navigate([{outlets: {[SHEET_OUTLET]: [sheet]}}], {
      queryParamsHandling: 'preserve'
    })
  }

  /** Resolves once the covered screen is alone again. */
  close(): Promise<void> {
    this.closing ??= this.leaveSheet().finally(() => {
      this.closing = null
    })
    return this.closing
  }

  /** For a message, which an open sheet would cover and its closing dismiss. */
  async waitUntilClosed(): Promise<void> {
    while (this.isOpen()) {
      await firstValueFrom(
        this.router.events.pipe(
          filter((event) => event instanceof NavigationEnd)
        )
      )
    }
  }

  /** Names what takes the focus when a sheet closes and its opener is gone. */
  returnFocusTo(target: HTMLElement): void {
    this.focusTarget = target
  }

  focusReturnTarget(): void {
    this.focusTarget?.focus({preventScroll: true})
  }

  private isOpen(): boolean {
    return SHEET_OUTLET in this.router.parseUrl(this.router.url).root.children
  }

  private async leaveSheet(): Promise<void> {
    // Reached by its address, as from the home screen or after logging in, the
    // sheet has no screen before it to go back to.
    if (this.router.lastSuccessfulNavigation()?.previousNavigation == null) {
      await this.router.navigate([{outlets: {[SHEET_OUTLET]: null}}], {
        queryParamsHandling: 'preserve',
        replaceUrl: true
      })
      return
    }
    const left = firstValueFrom(
      this.router.events.pipe(filter((event) => event instanceof NavigationEnd))
    )
    this.location.back()
    await left
  }

  /** Whether the screen itself, sheet or not, has this address. */
  covers(path: string): boolean {
    // Read for its signal, so that whoever asks learns of the next page.
    this.router.lastSuccessfulNavigation()
    const screen = this.router.parseUrl(this.router.url).root.children[
      PRIMARY_OUTLET
    ]
    return screen?.segments.map((segment) => segment.path).join('/') === path
  }
}
