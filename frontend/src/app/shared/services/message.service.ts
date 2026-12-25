import {inject, Injectable, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {NavigationEnd, Router} from '@angular/router'
import {filter} from 'rxjs'
import type {Message} from '../models/message'

type MessageHolder = 'focus' | 'pointer'

const UNDO_TIME = 20_000
const PLAIN_TIME = 9_000

/**
 * The one message at the bottom of the screen that says what a change did and
 * offers to take it back. It closes by itself, and when the page is left, so
 * Undo never changes something out of view: a message about the page that
 * follows is shown after the navigation.
 */
@Injectable({providedIn: 'root'})
export class MessageService {
  private readonly shownMessage = signal<Message | null>(null)
  readonly message = this.shownMessage.asReadonly()
  private readonly elementsToKeepClear = new Set<HTMLElement>()
  private closingTimer: ReturnType<typeof setTimeout> | undefined
  private readonly holders = new Set<MessageHolder>()

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.dismiss()
      })
  }

  show(message: Message): void {
    this.shownMessage.set(message)
    this.restartClosing()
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
    if (this.holders.size > 0) return
    this.closingTimer = setTimeout(
      () => {
        this.dismiss()
      },
      this.shownMessage()?.undo === undefined ? PLAIN_TIME : UNDO_TIME
    )
  }
}
