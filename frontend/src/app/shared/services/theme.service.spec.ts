import {TestBed} from '@angular/core/testing'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {THEME_STORAGE_KEY} from '../models/theme-storage-key'
import {ThemeService} from './theme.service'

function prefersDark(dark: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-color-scheme: dark)' && dark,
    media: query
  }))
}

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.style.colorScheme = ''
  })

  it('starts from the system preference when nothing is saved', () => {
    prefersDark(true)

    expect(TestBed.inject(ThemeService).mode()).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')
  })

  it('starts light when the system prefers light', () => {
    prefersDark(false)

    expect(TestBed.inject(ThemeService).mode()).toBe('light')
  })

  it('starts from the saved choice over the system preference', () => {
    prefersDark(true)
    localStorage.setItem(THEME_STORAGE_KEY, 'light')

    expect(TestBed.inject(ThemeService).mode()).toBe('light')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('switches mode on toggle, applies it and saves it', () => {
    prefersDark(false)
    const theme = TestBed.inject(ThemeService)

    theme.toggle()

    expect(theme.mode()).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })
})
