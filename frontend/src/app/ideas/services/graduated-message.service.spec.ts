import {BreakpointObserver} from '@angular/cdk/layout'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {of} from 'rxjs'
import {describe, expect, it} from 'vitest'
import {MessageService} from '../../shared/services/message.service'
import {buildIdea} from '../../shared/testing/build-idea'
import {flushResponse} from '../../shared/testing/flush-response'
import {GraduatedMessageService} from './graduated-message.service'

describe('GraduatedMessageService', () => {
  it('leaves copying to the page on the phone, and offers nothing when nothing needs the person', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: BreakpointObserver,
          useValue: {isMatched: () => true, observe: () => of({matches: true})}
        }
      ]
    })

    const showing = TestBed.inject(GraduatedMessageService).show(() =>
      buildIdea({id: 'kettle', stage: 'graduated'})
    )
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne(
        '/api/proposals?state=open'
      ),
      []
    )
    await showing

    expect(TestBed.inject(MessageService).message()).toEqual({
      text: 'Graduated'
    })
  })
})
