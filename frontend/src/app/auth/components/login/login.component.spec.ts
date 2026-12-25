import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {LoginComponent} from './login.component'

interface Login {
  message: Signal<{text: string; tone: string} | null>
  failed: Signal<boolean>
  loginUrl: Signal<string>
}

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>
  let login: Login

  beforeEach(() => {
    fixture = TestBed.createComponent(LoginComponent)
    login = fixture.componentInstance as unknown as Login
  })

  it('gives no reason on a first visit', () => {
    expect(login.message()).toBeNull()
    expect(login.failed()).toBe(false)
  })

  it.each([
    [
      'expired',
      'You were logged out. Log in again to go back to where you were.',
      'note'
    ],
    ['logged-out', 'You’re logged out.', 'done'],
    ['cancelled', 'You cancelled at GitHub. Nothing has changed.', 'note']
  ])('says quietly why the person is there: %s', (reason, text, tone) => {
    fixture.componentRef.setInput('reason', reason)

    expect(login.message()).toEqual({text, tone})
    expect(login.failed()).toBe(false)
  })

  it.each([
    [
      'too-late',
      'That login took longer than 10 minutes, so it no longer counts. Log in again.'
    ],
    [
      'other-browser',
      'That login was started in another browser. Log in again here.'
    ],
    [
      'github-unreachable',
      'GitHub can’t be reached right now. Try again in a moment.'
    ]
  ])('says why a login failed: %s', (reason, text) => {
    fixture.componentRef.setInput('reason', reason)

    expect(login.message()).toEqual({text, tone: 'failed'})
    expect(login.failed()).toBe(true)
  })

  it.each(['Call 555 to log in', '<b>hacked</b>', 'toString', ''])(
    'shows no text that the address made up: %j',
    (reason) => {
      fixture.componentRef.setInput('reason', reason)

      expect(login.message()).toBeNull()
    }
  )

  it('starts a login that leads back to the page the person asked for', () => {
    fixture.componentRef.setInput('returnTo', '/ideas/42?view=notes')

    expect(login.loginUrl()).toBe(
      '/api/auth/login?returnTo=%2Fideas%2F42%3Fview%3Dnotes'
    )
  })
})
