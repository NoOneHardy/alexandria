import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {Idea} from '@alexandria/common/idea-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {flushResponse} from '../../shared/testing/flush-response'
import {settle} from '../../shared/testing/settle'
import {CaptureDraftService} from './capture-draft.service'
import {IdeaCaptureService} from './idea-capture.service'
import {OtherIdeasService} from '../../shared/services/other-ideas.service'
import {RelatedIdeasService} from './related-ideas.service'

const CLOCK = buildIdea({id: 'clock', title: 'Pantry clock'})
const CAMERA = buildIdea({id: 'camera', title: 'Fridge camera'})
const LAMP = buildIdea({id: 'lamp', title: 'Bedtime lamp'})
const VIOLIN = buildIdea({id: 'violin', title: 'Violin stand'})

describe('RelatedIdeasService', () => {
  let related: RelatedIdeasService

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        CaptureDraftService,
        IdeaCaptureService,
        OtherIdeasService,
        RelatedIdeasService
      ]
    })
    related = TestBed.inject(RelatedIdeasService)
    TestBed.inject(OtherIdeasService).load()
    await answerIdeas([CLOCK, CAMERA, LAMP, VIOLIN])
  })

  async function answerIdeas(ideas: Idea[]): Promise<void> {
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas'),
      ideas
    )
    await settle()
  }

  function typeTitle(title: string): string[] {
    TestBed.inject(CaptureDraftService).draft.update((draft) => ({
      ...draft,
      title
    }))
    return related.relatedIdeas().map(({idea}) => idea.id)
  }

  it('keeps a row in its place while a closer match appears', () => {
    expect(typeTitle('Pantry')).toEqual(['clock'])

    expect(typeTitle('Pantry fridge camera')).toEqual(['clock', 'camera'])
  })

  it('gives the place of a row that leaves to a new match, so that the others stay', () => {
    expect(typeTitle('Pantry fridge bedtime')).toEqual([
      'clock',
      'camera',
      'lamp'
    ])

    expect(typeTitle('Violin fridge bedtime')).toEqual([
      'violin',
      'camera',
      'lamp'
    ])
  })

  it('lists the Ideas captured in a row below the matches, each once', () => {
    related.capturedBefore.set([LAMP.id, CLOCK.id, 'deleted'])
    typeTitle('Fridge clock')

    expect(
      related
        .relatedIdeas()
        .map(({idea, capturedJustNow}) => [idea.id, capturedJustNow])
    ).toEqual([
      [CLOCK.id, true],
      [CAMERA.id, false],
      [LAMP.id, true]
    ])
  })

  it('leaves out an Idea captured in a row that was merged since', async () => {
    TestBed.inject(OtherIdeasService).load()
    await answerIdeas([{...LAMP, mergedIntoTitle: VIOLIN.title}, VIOLIN])
    related.capturedBefore.set([LAMP.id])

    expect(related.relatedIdeas()).toEqual([])
  })
})
