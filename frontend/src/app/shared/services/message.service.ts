import {inject, Injectable, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  Router
} from '@angular/router'
import {filter, firstValueFrom} from 'rxjs'
import type {Message} from '../models/message'
import {DraftService} from './draft.service'

type MessageHolder = 'focus' | 'pointer'

const TIME_TO_ACT = 20_000
const PLAIN_TIME = 9_000
const AFTER_LOGIN_KEY = 'message-after-login'

/**
 * The one message at the bottom of the screen that says what a change did and
 * offers to take it back. It closes by itself, and when the page is left, so
 * Undo never changes something out of view: a message about the page that
 * follows is shown after the navigation.
 */
@Injectable({providedIn: 'root'})
export class MessageService {
  private readonly router = inject(Router)
  private readonly drafts = inject(DraftService)
  private readonly shownMessage = signal<Message | null>(null)
  readonly message = this.shownMessage.asReadonly()
  private readonly elementsToKeepClear = new Set<HTMLElement>()
  private closingTimer: ReturnType<typeof setTimeout> | undefined
  private readonly holders = new Set<MessageHolder>()

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.dismiss()
      })
    const kept = this.drafts.read(AFTER_LOGIN_KEY)
    if (kept === null) return
    this.drafts.discard(AFTER_LOGIN_KEY)
    void this.showAfterNavigation({text: kept, stays: true})
  }

  /** For what the end of the session kept from being said: logging in loads the app anew. */
  keepForAfterLogin(text: string): void {
    this.drafts.keep(AFTER_LOGIN_KEY, text)
  }

  show(message: Message): void {
    this.shownMessage.set(message)
    this.restartClosing()
  }

  /**
   * Shows the message on the page that a running navigation leads to, whose
   * end would close it.
   */
  async showAfterNavigation(message: Message): Promise<void> {
    if (this.router.currentNavigation() !== null) {
      await firstValueFrom(
        this.router.events.pipe(
          filter(
            (event) =>
              event instanceof NavigationEnd ||
              event instanceof NavigationCancel ||
              event instanceof NavigationError
          )
        )
      )
    }
    this.show(message)
  }

  dismiss(): void {
    this.shownMessage.set(null)
    // The bar leaves with the message, and tells of no pointer or focus
    // leaving it.
    this.holders.clear()
    clearTimeout(this.closingTimer)
  }

  /** Takes back the change of the message shown, if it offers that. */
  async undo(): Promise<void> {
    const undo = this.shownMessage()?.undo
    if (undo === undefined) return
    this.dismiss()
    if (await undo.run()) this.show({text: undo.undoneText ?? 'Undone'})
  }

  /**
   * Keeps the message open while it has the focus or the pointer. Each holds
   * it on its own, so the pointer leaving doesn't close a focused message.
   */
  hold(holder: MessageHolder): void {
    this.holders.add(holder)
    clearTimeout(this.closingTimer)
  }

  release(holder: MessageHolder): void {
    if (!this.holders.delete(holder)) return
    if (this.shownMessage() !== null) this.restartClosing()
  }

  /**
   * Names an element the message must not lie on when it appears, such as the
   * button for the next stage. Returns how to take the element back.
   */
  keepClear(element: HTMLElement): () => void {
    this.elementsToKeepClear.add(element)
    return () => this.elementsToKeepClear.delete(element)
  }

  listElementsToKeepClear(): HTMLElement[] {
    return [...this.elementsToKeepClear]
  }

  private restartClosing(): void {
    clearTimeout(this.closingTimer)
    const message = this.shownMessage()
    if (this.holders.size > 0 || message?.stays) return
    const offersSomething =
      message?.undo !== undefined || message?.actions !== undefined
    this.closingTimer = setTimeout(
      () => {
        this.dismiss()
      },
      offersSomething ? TIME_TO_ACT : PLAIN_TIME
    )
  }
}
