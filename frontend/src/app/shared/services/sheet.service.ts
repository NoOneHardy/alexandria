import {Location} from '@angular/common'
import {DOCUMENT, inject, Injectable} from '@angular/core'
import {NavigationEnd, PRIMARY_OUTLET, Router} from '@angular/router'
import {
  type SheetHistory,
  sheetHistorySchema
} from '@alexandria/common/sheet-history-schema'
import {filter, firstValueFrom} from 'rxjs'
import type {SheetName} from '../models/sheet-name'
import {SHEET_OUTLET} from './sheet-outlet'

/**
 * Opens and closes the sheets for short tasks. A sheet has an address of its
 * own beside that of the screen it covers, `/problems(sheet:capture)`, so the
 * screen stays as it is, and the browser's Back closes the sheet. What opens
 * inside a sheet, such as a related Idea, has an address below that of the
 * sheet, so Back leaves it first.
 *
 * An open sheet stays over `router.navigate(['/…'])`: a navigation that must
 * close it names its outlet, as `ExpiredSessionService` does. What a sheet
 * starts with travels in a service that hands it out once, such as
 * `CaptureForProblemService`.
 */
@Injectable({providedIn: 'root'})
export class SheetService {
  private readonly router = inject(Router)
  private readonly location = inject(Location)
  private readonly document = inject(DOCUMENT)
  private closing: Promise<void> | null = null
  private closingInside: Promise<void> | null = null
  private focusTarget: HTMLElement | null = null

  async open(sheet: SheetName): Promise<void> {
    await this.navigate([sheet], {stepsToScreen: 1, openedInside: false})
  }

  async openInside(sheet: SheetName, path: string[]): Promise<void> {
    const {stepsToScreen} = this.readHistory()
    await this.navigate([sheet, ...path], {
      stepsToScreen: stepsToScreen === null ? null : stepsToScreen + 1,
      openedInside: true
    })
  }

  /** Resolves once the sheet shows alone what it holds itself. */
  closeInside(sheet: SheetName): Promise<void> {
    this.closingInside ??= this.leaveInside(sheet).finally(() => {
      this.closingInside = null
    })
    return this.closingInside
  }

  private async leaveInside(sheet: SheetName): Promise<void> {
    if (this.readHistory().openedInside) {
      await this.goBack(1)
      return
    }
    await this.navigate(
      [sheet],
      {stepsToScreen: null, openedInside: false},
      true
    )
  }

  /** Resolves once the covered screen is alone again. */
  close(): Promise<void> {
    this.closing ??= this.leaveSheet().finally(() => {
      this.closing = null
    })
    return this.closing
  }

  /**
   * Leaves the sheet for another page, which takes the focus, so that Back
   * leads from there to the screen the sheet covered.
   */
  async closeAndOpen(path: string[]): Promise<void> {
    await this.close()
    if (this.document.activeElement instanceof HTMLElement) {
      this.document.activeElement.blur()
    }
    await this.router.navigate(path)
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
    const {stepsToScreen} = this.readHistory()
    // Reached by its address, as from the home screen or after logging in, the
    // sheet has no screen before it to go back to.
    if (stepsToScreen === null) {
      await this.navigate(null, null, true)
      return
    }
    await this.goBack(stepsToScreen)
  }

  private async navigate(
    sheetPath: string[] | null,
    state: SheetHistory | null,
    replaceUrl = false
  ): Promise<void> {
    await this.router.navigate([{outlets: {[SHEET_OUTLET]: sheetPath}}], {
      queryParamsHandling: 'preserve',
      replaceUrl,
      ...(state === null ? {} : {state})
    })
  }

  private async goBack(steps: number): Promise<void> {
    const left = firstValueFrom(
      this.router.events.pipe(filter((event) => event instanceof NavigationEnd))
    )
    this.location.historyGo(-steps)
    await left
  }

  private readHistory(): SheetHistory {
    return sheetHistorySchema.parse(this.location.getState() ?? {})
  }

  /** The path of the screen itself, without that of a sheet over it. */
  getScreenPath(): string {
    // Read for its signal, so that whoever asks learns of the next page.
    this.router.lastSuccessfulNavigation()
    const screen = this.router.parseUrl(this.router.url).root.children[
      PRIMARY_OUTLET
    ]
    return screen?.segments.map(({path}) => path).join('/') ?? ''
  }
}
