import {DOCUMENT} from '@angular/common'
import {Injectable, inject, signal} from '@angular/core'
import type {ThemeMode} from '../models/theme-mode'

const THEME_STORAGE_KEY = 'alexandria-theme'

/**
 * Holds whether the app is light or dark and sets it as the `color-scheme` of
 * the root element, which every `light-dark()` colour follows.
 */
@Injectable({providedIn: 'root'})
export class ThemeService {
  private readonly document = inject(DOCUMENT)
  private readonly current = signal<ThemeMode>(this.readStartingMode())
  readonly mode = this.current.asReadonly()

  constructor() {
    this.apply(this.current())
  }

  toggle(): void {
    const next = this.current() === 'dark' ? 'light' : 'dark'
    this.current.set(next)
    this.apply(next)
    this.document.defaultView?.localStorage.setItem(THEME_STORAGE_KEY, next)
  }

  private apply(mode: ThemeMode): void {
    this.document.documentElement.style.colorScheme = mode
  }

  private readStartingMode(): ThemeMode {
    const view = this.document.defaultView
    const saved = view?.localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
    return view?.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }
}
