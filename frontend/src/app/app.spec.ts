import { TestBed } from '@angular/core/testing'
import { describe, expect, it } from 'vitest'
import { App } from './app'

describe('App shell', () => {
  it('shows the app name as the page heading', async () => {
    const fixture = TestBed.createComponent(App)
    await fixture.whenStable()

    const root = fixture.nativeElement as HTMLElement
    expect(root.querySelector('h1')?.textContent.trim()).toBe('Alexandria')
  })
})
