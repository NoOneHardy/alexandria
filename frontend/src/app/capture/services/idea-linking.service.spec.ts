import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {ChosenLink} from '@alexandria/common/chosen-link-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {IdeasService} from '../../shared/services/ideas.service'
import {buildIdea} from '../../shared/testing/build-idea'
import {flushResponse} from '../../shared/testing/flush-response'
import {settle} from '../../shared/testing/settle'
import {IdeaLinkingService} from './idea-linking.service'

const TEAPOT = buildIdea({id: 'teapot', version: 1})
const TO_KETTLE: ChosenLink = {
  type: 'builds-on',
  linkedIdea: {id: 'kettle', title: 'Tea-minded kettle'}
}
const TO_LAMP: ChosenLink = {
  type: 'conflicts-with',
  linkedIdea: {id: 'lamp', title: 'Bedtime lamp'}
}
const LINKS_URL = '/api/ideas/teapot/links'

function linkTeapot(version: number, ...links: ChosenLink[]): Idea {
  return {
    ...TEAPOT,
    version,
    links: links.map(({type, linkedIdea}) => ({
      id: `to-${linkedIdea.id}`,
      relationship: type,
      linkedIdea
    }))
  }
}

describe('IdeaLinkingService', () => {
  let linking: IdeaLinkingService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    linking = TestBed.inject(IdeaLinkingService)
    http = TestBed.inject(HttpTestingController)
  })

  async function answerLink(
    {type, linkedIdea}: ChosenLink,
    version: number,
    body: object,
    status = 200
  ): Promise<void> {
    const request = http.expectOne(LINKS_URL)
    expect(request.request.body).toEqual({
      type,
      linkedIdeaId: linkedIdea.id,
      version
    })
    flushResponse(request, body, status)
    await settle()
  }

  async function answerRead(idea: Idea): Promise<void> {
    flushResponse(http.expectOne('/api/ideas/teapot'), idea)
    await settle()
  }

  it('sends one Link after the other, each with the version of the one before', async () => {
    const missing = linking.addLinks(TEAPOT, [TO_KETTLE, TO_LAMP])

    await answerLink(TO_KETTLE, 1, linkTeapot(2, TO_KETTLE))
    await answerLink(TO_LAMP, 2, linkTeapot(3, TO_KETTLE, TO_LAMP))

    expect(await missing).toEqual([])
  })

  it('hands back only the Link that failed, and still sends the others', async () => {
    const missing = linking.addLinks(TEAPOT, [TO_KETTLE, TO_LAMP])

    await answerLink(TO_KETTLE, 1, {}, 500)
    await answerRead(TEAPOT)
    await answerLink(TO_LAMP, 1, linkTeapot(2, TO_LAMP))

    expect(await missing).toEqual([TO_KETTLE])
    http.expectOne('/api/ideas')
    expect(TestBed.inject(IdeasService).lastLinkedIds()).toEqual(['lamp'])
  })

  it('doesn’t take another kind of Link to the same Idea for the one that failed', async () => {
    const missing = linking.addLinks(TEAPOT, [TO_KETTLE])

    await answerLink(TO_KETTLE, 1, {}, 500)
    await answerRead({
      ...linkTeapot(1, {...TO_KETTLE, type: 'conflicts-with'})
    })

    expect(await missing).toEqual([TO_KETTLE])
  })

  it('counts a Link as made when only its answer was lost', async () => {
    const missing = linking.addLinks(TEAPOT, [TO_KETTLE, TO_LAMP])

    http.expectOne(LINKS_URL).error(new ProgressEvent('error'))
    await settle()
    await answerRead(linkTeapot(2, TO_KETTLE))
    await answerLink(TO_LAMP, 2, linkTeapot(3, TO_KETTLE, TO_LAMP))

    expect(await missing).toEqual([])
  })

  it('sends a Link once more when the Idea has changed since it was read', async () => {
    const missing = linking.addLinks(TEAPOT, [TO_KETTLE])

    await answerLink(TO_KETTLE, 1, {}, 409)
    await answerRead(linkTeapot(4))
    await answerLink(TO_KETTLE, 4, linkTeapot(5, TO_KETTLE))

    expect(await missing).toEqual([])
  })

  it('gives a Link up when the Idea can’t be read either', async () => {
    const missing = linking.addLinks(TEAPOT, [TO_KETTLE])

    await answerLink(TO_KETTLE, 1, {}, 500)
    http.expectOne('/api/ideas/teapot').error(new ProgressEvent('error'))

    expect(await missing).toEqual([TO_KETTLE])
  })
})
