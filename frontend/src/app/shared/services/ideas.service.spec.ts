import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import {beforeEach, describe, expect, it} from 'vitest'
import {flushResponse} from '../testing/flush-response'
import {buildContribution} from '../testing/build-contribution'
import {buildIdea} from '../testing/build-idea'
import {buildIdeaProblem} from '../testing/build-idea-problem'
import {IdeasService} from './ideas.service'

const KETTLE_STATEMENT = 'A kettle that remembers how each person takes tea'
const KETTLE_TITLE = 'Tea-minded kettle'
const RENAMED_KETTLE_TITLE = 'Remembering kettle'
const REWRITTEN_KETTLE_STATEMENT =
  'A kettle that brews each person’s tea the way they like it'

const SAVED_IDEA = buildIdea({
  id: 'idea-1',
  title: KETTLE_TITLE,
  coreStatement: KETTLE_STATEMENT,
  missingRequirements: ['problem'],
  contributions: [buildContribution({kind: 'captured', body: KETTLE_STATEMENT})]
})

const IDEA_TITLE_TAKEN = {
  type: IDEA_TITLE_TAKEN_TYPE,
  title: 'Title taken',
  status: 409,
  detail: `The Idea idea-1 already has the Title "${KETTLE_TITLE}"; choose another`,
  ideaId: 'idea-1'
}

const KETTLE_FIRST_STEP = 'Ask five tea drinkers how they take their tea'

const KETTLE_QUESTION = 'Who shares a kettle?'
const QUESTION_ID = 'question-1'

const ASKED_IDEA = {
  ...SAVED_IDEA,
  version: 2,
  questions: [
    {id: QUESTION_ID, text: KETTLE_QUESTION, blocking: true, answer: null}
  ]
}

const KETTLE_ASSUMPTION = 'People tell the kettle how they take tea'
const ASSUMPTION_ID = 'assumption-1'
const REWORDED_KETTLE_ASSUMPTION =
  'The kettle can learn how each person takes tea'
const KETTLE_REFUTING_NOTE = 'Nobody wanted to tell a kettle anything'

const KETTLE_NOTE = 'A friend said their kettle sings when the water is ready'

const NOTED_IDEA = {
  ...SAVED_IDEA,
  version: 2,
  contributions: [
    ...SAVED_IDEA.contributions,
    buildContribution({
      kind: 'note',
      body: KETTLE_NOTE,
      createdAt: '2026-12-13T09:45:00.000Z'
    })
  ]
}

const ASSUMING_IDEA = {
  ...SAVED_IDEA,
  version: 2,
  assumptions: [
    {id: ASSUMPTION_ID, text: KETTLE_ASSUMPTION, state: 'untested', note: null}
  ]
}

const LINKED_IDEA = {
  ...SAVED_IDEA,
  version: 2,
  links: [
    {
      id: 'link-1',
      relationship: 'builds-on',
      linkedIdea: {id: 'idea-2', title: 'Self-warming teapot'}
    }
  ]
}

const RAIN_CAPTURE: CaptureIdea = {
  title: 'Rain',
  coreStatement: 'A stray thought about rain',
  ideaType: 'other',
  problemIds: [],
  questions: [],
  assumptions: []
}

const CAPTURED_RAIN_IDEA = {...SAVED_IDEA, id: 'idea-2', stage: null}

describe('IdeasService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
  })

  it('holds the Ideas the list endpoint returns', async () => {
    const ideas = TestBed.inject(IdeasService)
    const loading = ideas.load()
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas'),
      [SAVED_IDEA]
    )
    await loading

    expect(ideas.ideas()).toEqual([SAVED_IDEA])
  })

  it('is loading until the list endpoint answers', async () => {
    const ideas = TestBed.inject(IdeasService)
    const load = ideas.load()

    expect(ideas.loading()).toBe(true)
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas'),
      [SAVED_IDEA]
    )
    await load
    expect(ideas.loading()).toBe(false)
  })

  it('is no longer loading once the list endpoint fails', async () => {
    const ideas = TestBed.inject(IdeasService)
    const load = ideas.load()
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas'),
      null,
      500
    )

    await expect(load).rejects.toThrow()
    expect(ideas.loading()).toBe(false)
  })

  it('shows a saved Idea in the list, which a load answered from before the save leaves alone', async () => {
    const ideas = TestBed.inject(IdeasService)
    const http = TestBed.inject(HttpTestingController)
    const other = buildIdea({id: 'idea-2'})
    const loading = ideas.load()
    flushResponse(http.expectOne('/api/ideas'), [SAVED_IDEA, other])
    await loading

    const loadingAgain = ideas.load()
    ideas.showSaved(ASKED_IDEA)
    expect(ideas.ideas()).toEqual([ASKED_IDEA, other])
    flushResponse(http.expectOne('/api/ideas'), [SAVED_IDEA, other])
    await loadingAgain
    expect(ideas.ideas()).toEqual([ASKED_IDEA, other])

    const reloading = ideas.load()
    const newest = {...ASKED_IDEA, version: 3}
    flushResponse(http.expectOne('/api/ideas'), [newest])
    await reloading
    expect(ideas.ideas()).toEqual([newest])
  })

  it('adds a captured Idea after the ones already held', async () => {
    const ideas = TestBed.inject(IdeasService)
    const loading = ideas.load()
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas'),
      [SAVED_IDEA]
    )
    await loading

    const capturing = ideas.capture({
      title: 'Rain',
      coreStatement: 'A stray thought about rain',
      ideaType: 'other',
      problemIds: [],
      questions: [],
      assumptions: []
    })
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas'
    })
    expect(request.request.body).toEqual({
      title: 'Rain',
      coreStatement: 'A stray thought about rain',
      ideaType: 'other',
      problemIds: [],
      questions: [],
      assumptions: []
    })
    flushResponse(request, {...SAVED_IDEA, id: 'idea-2', stage: null})
    expect(await capturing).toMatchObject({
      status: 'captured',
      idea: {id: 'idea-2'}
    })

    expect(ideas.ideas().map((idea) => idea.id)).toEqual(['idea-1', 'idea-2'])
  })

  describe('merge', () => {
    const MERGED_IDEA = {...SAVED_IDEA, id: 'idea-3', title: 'Warm tea set'}
    const NEW_IDEA = {
      title: 'Warm tea set',
      coreStatement: KETTLE_STATEMENT,
      ideaType: 'software'
    } as const

    function merge() {
      const merging = TestBed.inject(IdeasService).merge(
        [
          {id: 'idea-1', version: 1},
          {id: 'idea-2', version: 4}
        ],
        NEW_IDEA
      )
      const request = TestBed.inject(HttpTestingController).expectOne({
        method: 'POST',
        url: '/api/merges'
      })
      return {merging, request}
    }

    it('sends the version of every original and returns the new Idea', async () => {
      const {merging, request} = merge()

      expect(request.request.body).toEqual({
        ...NEW_IDEA,
        originals: [
          {ideaId: 'idea-1', version: 1},
          {ideaId: 'idea-2', version: 4}
        ]
      })
      flushResponse(request, MERGED_IDEA)
      expect(await merging).toEqual({status: 'saved', value: MERGED_IDEA})
    })

    it('tells a taken Title from a stale version', async () => {
      const taken = merge()
      taken.request.flush(IDEA_TITLE_TAKEN, {
        status: 409,
        statusText: 'Conflict'
      })
      expect(await taken.merging).toEqual({
        status: 'title-taken',
        holderId: 'idea-1'
      })

      const stale = merge()
      stale.request.flush(
        {type: 'about:blank', title: 'Version conflict', status: 409},
        {status: 409, statusText: 'Conflict'}
      )
      expect(await stale.merging).toEqual({status: 'conflict'})
    })
  })

  it('keeps a captured Idea when an older load answers after it', async () => {
    const ideas = TestBed.inject(IdeasService)
    const http = TestBed.inject(HttpTestingController)
    const loading = ideas.load()
    const olderLoad = http.expectOne('/api/ideas')
    const capturing = ideas.capture(RAIN_CAPTURE)
    flushResponse(
      http.expectOne({method: 'POST', url: '/api/ideas'}),
      CAPTURED_RAIN_IDEA
    )
    await capturing
    flushResponse(http.expectOne('/api/ideas'), [
      SAVED_IDEA,
      CAPTURED_RAIN_IDEA
    ])
    flushResponse(olderLoad, [SAVED_IDEA])
    await loading

    expect(ideas.ideas().map((idea) => idea.id)).toEqual(['idea-1', 'idea-2'])
  })

  it('is loading until the load after a capture answers', async () => {
    const ideas = TestBed.inject(IdeasService)
    const http = TestBed.inject(HttpTestingController)
    const load = ideas.load()
    const olderLoad = http.expectOne('/api/ideas')
    const capturing = ideas.capture(RAIN_CAPTURE)
    flushResponse(
      http.expectOne({method: 'POST', url: '/api/ideas'}),
      CAPTURED_RAIN_IDEA
    )
    await capturing
    const newerLoad = http.expectOne('/api/ideas')
    flushResponse(olderLoad, [SAVED_IDEA])
    await new Promise((resolve) => setTimeout(resolve))

    expect(ideas.loading()).toBe(true)
    flushResponse(newerLoad, [SAVED_IDEA, CAPTURED_RAIN_IDEA])
    await load
    expect(ideas.loading()).toBe(false)
  })

  it('fails an older load when the newer load after a capture fails', async () => {
    const ideas = TestBed.inject(IdeasService)
    const http = TestBed.inject(HttpTestingController)
    const loading = ideas.load()
    const olderLoad = http.expectOne('/api/ideas')
    const capturing = ideas.capture(RAIN_CAPTURE)
    flushResponse(
      http.expectOne({method: 'POST', url: '/api/ideas'}),
      CAPTURED_RAIN_IDEA
    )
    await capturing
    flushResponse(http.expectOne('/api/ideas'), null, 500)
    flushResponse(olderLoad, [SAVED_IDEA])

    await expect(loading).rejects.toThrow()
  })

  it('reads one Idea', async () => {
    const ideas = TestBed.inject(IdeasService)
    const reading = ideas.get('idea-1')
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas/idea-1'),
      SAVED_IDEA
    )

    expect(await reading).toEqual(SAVED_IDEA)
  })

  it('reads no Idea when it is gone', async () => {
    const ideas = TestBed.inject(IdeasService)
    const reading = ideas.get('idea-1')
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas/idea-1'),
      null,
      404
    )

    expect(await reading).toBeNull()
  })

  it('fails to read an Idea when the backend fails', async () => {
    const ideas = TestBed.inject(IdeasService)
    const reading = ideas.get('idea-1')
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas/idea-1'),
      null,
      500
    )

    await expect(reading).rejects.toThrow()
  })

  it.each([{agentName: 'Claude'}, null])(
    'reads the Custom Building Set %j of an Idea',
    async (customBuildingSet) => {
      const ideas = TestBed.inject(IdeasService)
      const reading = ideas.getBuildingSet('idea-1')
      flushResponse(
        TestBed.inject(HttpTestingController).expectOne(
          '/api/ideas/idea-1/building-set'
        ),
        {customBuildingSet}
      )

      expect(await reading).toEqual(customBuildingSet)
    }
  )

  it('links a Problem to the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const linking = ideas.linkProblem({id: 'idea-1', version: 1}, 'problem-1')
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/problems/problem-1'
    })
    expect(request.request.body).toEqual({version: 1})
    const linked = {
      ...SAVED_IDEA,
      version: 2,
      problems: [buildIdeaProblem({id: 'problem-1'})]
    }
    flushResponse(request, linked)

    expect(await linking).toEqual({status: 'saved', value: linked})
  })

  it('unlinks a Problem from the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const unlinking = ideas.unlinkProblem(
      {id: 'idea-1', version: 2},
      'problem-1'
    )
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne({
        method: 'DELETE',
        url: '/api/ideas/idea-1/problems/problem-1?version=2'
      }),
      {...SAVED_IDEA, version: 3}
    )

    expect(await unlinking).toEqual({
      status: 'saved',
      value: {...SAVED_IDEA, version: 3}
    })
  })

  it('moves the version of the Idea it read to another stage', async () => {
    const ideas = TestBed.inject(IdeasService)
    const moving = ideas.moveStage({id: 'idea-1', version: 2}, 'explored')
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/stage'
    })
    expect(request.request.body).toEqual({stage: 'explored', version: 2})
    const explored = {...SAVED_IDEA, stage: 'explored', version: 3}
    flushResponse(request, explored)

    expect(await moving).toEqual({status: 'saved', value: explored})
  })

  it('shelves the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const shelving = ideas.shelve({id: 'idea-1', version: 2})
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas/idea-1/shelve'
    })
    expect(request.request.body).toEqual({version: 2})
    const shelved = {
      ...SAVED_IDEA,
      stage: 'shelved',
      shelvedFrom: 'spark',
      version: 3
    }
    flushResponse(request, shelved)

    expect(await shelving).toEqual({status: 'saved', value: shelved})
  })

  it('graduates the version of the Idea it read with its link', async () => {
    const ideas = TestBed.inject(IdeasService)
    const graduating = ideas.graduate(
      {id: 'idea-1', version: 6},
      'https://github.com/example/tea-kettle'
    )
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas/idea-1/graduate'
    })
    expect(request.request.body).toEqual({
      link: 'https://github.com/example/tea-kettle',
      version: 6
    })
    const graduated = {
      ...SAVED_IDEA,
      stage: 'graduated',
      graduationLink: 'https://github.com/example/tea-kettle',
      handOffBrief: '# Tea-minded kettle\n',
      version: 7
    }
    flushResponse(request, graduated)

    expect(await graduating).toEqual({status: 'saved', value: graduated})
  })

  it('revives the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const reviving = ideas.revive({id: 'idea-1', version: 3})
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas/idea-1/revive'
    })
    expect(request.request.body).toEqual({version: 3})
    flushResponse(request, {...SAVED_IDEA, version: 4})

    expect(await reviving).toEqual({
      status: 'saved',
      value: {...SAVED_IDEA, version: 4}
    })
  })

  it('sets the Idea Type of the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const setting = ideas.setIdeaType({id: 'idea-1', version: 2}, 'other')
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/type'
    })
    expect(request.request.body).toEqual({ideaType: 'other', version: 2})
    const other = {...SAVED_IDEA, ideaType: 'other', stage: null, version: 3}
    flushResponse(request, other)

    expect(await setting).toEqual({status: 'saved', value: other})
  })

  it('sets the Scale of the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const setting = ideas.setScale({id: 'idea-1', version: 2}, 'large')
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/scale'
    })
    expect(request.request.body).toEqual({scale: 'large', version: 2})
    const large = {...SAVED_IDEA, scale: 'large', version: 3}
    flushResponse(request, large)

    expect(await setting).toEqual({status: 'saved', value: large})
  })

  it('rewrites the Core Statement of the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const rewriting = ideas.rewriteCoreStatement(
      {id: 'idea-1', version: 2},
      REWRITTEN_KETTLE_STATEMENT
    )
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/core-statement'
    })
    expect(request.request.body).toEqual({
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      version: 2
    })
    const rewritten = {
      ...SAVED_IDEA,
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      version: 3
    }
    flushResponse(request, rewritten)

    expect(await rewriting).toEqual({status: 'saved', value: rewritten})
  })

  it('sets the First Step of the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const setting = ideas.setFirstStep(
      {id: 'idea-1', version: 2},
      KETTLE_FIRST_STEP
    )
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/first-step'
    })
    expect(request.request.body).toEqual({
      firstStep: KETTLE_FIRST_STEP,
      version: 2
    })
    const stepped = {...SAVED_IDEA, firstStep: KETTLE_FIRST_STEP, version: 3}
    flushResponse(request, stepped)

    expect(await setting).toEqual({status: 'saved', value: stepped})
  })

  it('clears the First Step of the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const clearing = ideas.clearFirstStep({id: 'idea-1', version: 3})
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne({
        method: 'DELETE',
        url: '/api/ideas/idea-1/first-step?version=3'
      }),
      {...SAVED_IDEA, version: 4}
    )

    expect(await clearing).toEqual({
      status: 'saved',
      value: {...SAVED_IDEA, version: 4}
    })
  })

  it('removes the Custom Building Set of the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const removing = ideas.removeBuildingSet({id: 'idea-1', version: 3})
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne({
        method: 'DELETE',
        url: '/api/ideas/idea-1/building-set?version=3'
      }),
      {...SAVED_IDEA, version: 4}
    )

    expect(await removing).toEqual({
      status: 'saved',
      value: {...SAVED_IDEA, version: 4}
    })
  })

  it('adds a Question to the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const adding = ideas.addQuestion(
      {id: 'idea-1', version: 1},
      {text: KETTLE_QUESTION, blocking: true}
    )
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas/idea-1/questions'
    })
    expect(request.request.body).toEqual({
      text: KETTLE_QUESTION,
      blocking: true,
      version: 1
    })
    flushResponse(request, ASKED_IDEA)

    expect(await adding).toEqual({status: 'saved', value: ASKED_IDEA})
  })

  it.each([
    {
      change: 'rewrites the text of',
      write: (ideas: IdeasService) =>
        ideas.editQuestion(ASKED_IDEA, QUESTION_ID, 'Who shares it at home?'),
      url: `/api/ideas/idea-1/questions/${QUESTION_ID}/text`,
      body: {text: 'Who shares it at home?', version: 2}
    },
    {
      change: 'answers',
      write: (ideas: IdeasService) =>
        ideas.answerQuestion(ASKED_IDEA, QUESTION_ID, 'Everyone in the flat'),
      url: `/api/ideas/idea-1/questions/${QUESTION_ID}/answer`,
      body: {answer: 'Everyone in the flat', version: 2}
    },
    {
      change: 'sets whether it is Blocking for',
      write: (ideas: IdeasService) =>
        ideas.setQuestionBlocking(ASKED_IDEA, QUESTION_ID, false),
      url: `/api/ideas/idea-1/questions/${QUESTION_ID}/blocking`,
      body: {blocking: false, version: 2}
    }
  ])(
    '$change a Question of the version it read',
    async ({write, url, body}) => {
      const ideas = TestBed.inject(IdeasService)
      const writing = write(ideas)
      const request = TestBed.inject(HttpTestingController).expectOne({
        method: 'PUT',
        url
      })
      expect(request.request.body).toEqual(body)
      const changed = {...ASKED_IDEA, version: 3}
      flushResponse(request, changed)

      expect(await writing).toEqual({status: 'saved', value: changed})
    }
  )

  it('reopens a Question of the version it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const reopening = ideas.reopenQuestion(ASKED_IDEA, QUESTION_ID)
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne({
        method: 'DELETE',
        url: `/api/ideas/idea-1/questions/${QUESTION_ID}/answer?version=2`
      }),
      {...ASKED_IDEA, version: 3}
    )

    expect(await reopening).toEqual({
      status: 'saved',
      value: {...ASKED_IDEA, version: 3}
    })
  })

  it('adds a note to the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const adding = ideas.addNote({id: 'idea-1', version: 1}, KETTLE_NOTE)
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas/idea-1/notes'
    })
    expect(request.request.body).toEqual({text: KETTLE_NOTE, version: 1})
    flushResponse(request, NOTED_IDEA)

    expect(await adding).toEqual({status: 'saved', value: NOTED_IDEA})
  })

  it('adds an Assumption to the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const adding = ideas.addAssumption(
      {id: 'idea-1', version: 1},
      KETTLE_ASSUMPTION
    )
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas/idea-1/assumptions'
    })
    expect(request.request.body).toEqual({text: KETTLE_ASSUMPTION, version: 1})
    flushResponse(request, ASSUMING_IDEA)

    expect(await adding).toEqual({status: 'saved', value: ASSUMING_IDEA})
  })

  it.each([
    {
      change: 'rewrites the text of',
      write: (ideas: IdeasService) =>
        ideas.editAssumption(
          ASSUMING_IDEA,
          ASSUMPTION_ID,
          REWORDED_KETTLE_ASSUMPTION
        ),
      url: `/api/ideas/idea-1/assumptions/${ASSUMPTION_ID}/text`,
      body: {text: REWORDED_KETTLE_ASSUMPTION, version: 2}
    },
    {
      change: 'marks Refuted with a note',
      write: (ideas: IdeasService) =>
        ideas.setAssumptionState(ASSUMING_IDEA, ASSUMPTION_ID, {
          state: 'refuted',
          note: KETTLE_REFUTING_NOTE
        }),
      url: `/api/ideas/idea-1/assumptions/${ASSUMPTION_ID}/state`,
      body: {state: 'refuted', note: KETTLE_REFUTING_NOTE, version: 2}
    },
    {
      change: 'marks Confirmed without a note',
      write: (ideas: IdeasService) =>
        ideas.setAssumptionState(ASSUMING_IDEA, ASSUMPTION_ID, {
          state: 'confirmed'
        }),
      url: `/api/ideas/idea-1/assumptions/${ASSUMPTION_ID}/state`,
      body: {state: 'confirmed', version: 2}
    }
  ])(
    '$change an Assumption of the version it read',
    async ({write, url, body}) => {
      const ideas = TestBed.inject(IdeasService)
      const writing = write(ideas)
      const request = TestBed.inject(HttpTestingController).expectOne({
        method: 'PUT',
        url
      })
      expect(request.request.body).toEqual(body)
      const changed = {...ASSUMING_IDEA, version: 3}
      flushResponse(request, changed)

      expect(await writing).toEqual({status: 'saved', value: changed})
    }
  )

  it('deletes the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const deleting = ideas.delete({id: 'idea-1', version: 3})
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne({
        method: 'DELETE',
        url: '/api/ideas/idea-1?version=3'
      }),
      null,
      204
    )

    expect(await deleting).toEqual({status: 'saved', value: undefined})
  })

  it('reports a deletion of a stale version as a conflict', async () => {
    const ideas = TestBed.inject(IdeasService)
    const deleting = ideas.delete({id: 'idea-1', version: 1})
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne(
        '/api/ideas/idea-1?version=1'
      ),
      {type: 'about:blank', title: 'Version conflict', status: 409},
      409
    )

    expect(await deleting).toEqual({status: 'conflict'})
  })

  it('reports a link to a stale version as a conflict', async () => {
    const ideas = TestBed.inject(IdeasService)
    const linking = ideas.linkProblem({id: 'idea-1', version: 1}, 'problem-1')
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne(
        '/api/ideas/idea-1/problems/problem-1'
      ),
      {type: 'about:blank', title: 'Version conflict', status: 409},
      409
    )

    expect(await linking).toEqual({status: 'conflict'})
  })

  it('reports a capture with a taken Title as taken by the Idea holding it, and holds no new Idea', async () => {
    const ideas = TestBed.inject(IdeasService)
    const capturing = ideas.capture({
      title: KETTLE_TITLE,
      coreStatement: 'A stray thought about tea',
      ideaType: 'other',
      problemIds: [],
      questions: [],
      assumptions: []
    })
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne('/api/ideas'),
      IDEA_TITLE_TAKEN,
      409
    )

    expect(await capturing).toEqual({status: 'title-taken', holderId: 'idea-1'})
    expect(ideas.ideas()).toEqual([])
  })

  it('adds a Link to the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const link = {type: 'builds-on', linkedIdeaId: 'idea-2'} as const
    const adding = ideas.addLink({id: 'idea-1', version: 1}, link)
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/ideas/idea-1/links'
    })
    expect(request.request.body).toEqual({...link, version: 1})
    flushResponse(request, LINKED_IDEA, 201)

    expect(await adding).toEqual({status: 'saved', value: LINKED_IDEA})
  })

  it('removes a Link from the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const removing = ideas.removeLink({id: 'idea-1', version: 2}, 'link-1')
    const unlinked = {...SAVED_IDEA, version: 3}
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne({
        method: 'DELETE',
        url: '/api/ideas/idea-1/links/link-1?version=2'
      }),
      unlinked
    )

    expect(await removing).toEqual({status: 'saved', value: unlinked})
  })

  it('renames the version of the Idea it read', async () => {
    const ideas = TestBed.inject(IdeasService)
    const renaming = ideas.rename(
      {id: 'idea-1', version: 2},
      RENAMED_KETTLE_TITLE
    )
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: '/api/ideas/idea-1/title'
    })
    expect(request.request.body).toEqual({
      title: RENAMED_KETTLE_TITLE,
      version: 2
    })
    const renamed = {...SAVED_IDEA, title: RENAMED_KETTLE_TITLE, version: 3}
    flushResponse(request, renamed)

    expect(await renaming).toEqual({status: 'saved', value: renamed})
  })

  it('reports a rename to a taken Title as taken by the Idea holding it', async () => {
    const ideas = TestBed.inject(IdeasService)
    const renaming = ideas.rename({id: 'idea-2', version: 1}, KETTLE_TITLE)
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne(
        '/api/ideas/idea-2/title'
      ),
      IDEA_TITLE_TAKEN,
      409
    )

    expect(await renaming).toEqual({status: 'title-taken', holderId: 'idea-1'})
  })

  it('reports a rename of a stale version as a conflict', async () => {
    const ideas = TestBed.inject(IdeasService)
    const renaming = ideas.rename(
      {id: 'idea-1', version: 1},
      RENAMED_KETTLE_TITLE
    )
    flushResponse(
      TestBed.inject(HttpTestingController).expectOne(
        '/api/ideas/idea-1/title'
      ),
      {type: 'about:blank', title: 'Version conflict', status: 409},
      409
    )

    expect(await renaming).toEqual({status: 'conflict'})
  })
})
