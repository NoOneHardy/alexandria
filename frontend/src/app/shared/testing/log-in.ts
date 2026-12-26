import {HttpTestingController} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {SessionService} from '../services/session.service'
import {flushResponse} from './flush-response'

/** Gives the session an Account, as the guard does when a page loads. */
export async function logIn(): Promise<void> {
  const loaded = TestBed.inject(SessionService).load()
  flushResponse(TestBed.inject(HttpTestingController).expectOne('/api/me'), {
    id: 'account-1',
    displayName: 'Ada Lovelace',
    avatarUrl: null
  })
  await loaded
}
