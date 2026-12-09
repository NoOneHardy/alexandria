import {DOCUMENT} from '@angular/common'
import {Injectable, inject, signal} from '@angular/core'
import type {ThemeMode} from '../models/theme-mode'
import {THEME_STORAGE_KEY} from '../models/theme-storage-key'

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
