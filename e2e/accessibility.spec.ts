import {refusePosts} from './refuse-posts.ts'
import {showIdeaGroup} from './show-idea-group.ts'
import {openScreen} from './open-screen.ts'
import {linkProblem} from './link-problem.ts'
import {addToMerge} from './add-to-merge.ts'
import {openMerge} from './open-merge.ts'
import {addQuestionOverMcp} from './add-question-over-mcp.ts'
import {KETTLE_REFUTING_NOTE} from './kettle-refuting-note.ts'
import {markAssumption} from './mark-assumption.ts'
import {addAssumption} from './add-assumption.ts'
import {getStage} from './get-stage.ts'
import {shelveSpark} from './shelve-spark.ts'
import {getWayBack} from './get-way-back.ts'
import {expect, test} from '@playwright/test'
import {getLink} from './get-link.ts'
import {chooseForFirstStep} from './choose-for-first-step.ts'
import {unlinkProblem} from './unlink-problem.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {openAccountMenu} from './open-account-menu.ts'
import {getSimilarProblem} from './get-similar-problem.ts'
import {openAddProblem} from './open-add-problem.ts'
import {openCapture} from './open-capture.ts'
import {expectCapturedIdea} from './expect-captured-idea.ts'
import {addLink} from './add-link.ts'
import {askQuestion} from './ask-question.ts'
import {chooseForEntry} from './choose-for-entry.ts'
import {getLinkTypeButton} from './get-link-type-button.ts'
import {getMessage} from './get-message.ts'
import {getNeedsYouCard} from './get-needs-you-card.ts'
import {getOpenedIdea} from './get-opened-idea.ts'
import {getRelatedIdea} from './get-related-idea.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {LONG_KETTLE_QUESTION} from './long-kettle-question.ts'
import {openRow} from './open-row.ts'
import {saveFirstStep} from './save-first-step.ts'
import {addProblem} from './add-problem.ts'
import {attachHandOffBrief} from './attach-hand-off-brief.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {deleteShownIdea} from './delete-shown-idea.ts'
import {disableWebGl} from './disable-web-gl.ts'
import {chooseScale} from './choose-scale.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {openNewIdea} from './open-new-idea.ts'
import {expectNoAxeViolations} from './expect-no-axe-violations.ts'
import {keepAgentFromAnswering} from './keep-agent-from-answering.ts'
import {getIdeaGroup} from './get-idea-group.ts'
import {getIdeaGroupMenu} from './get-idea-group-menu.ts'
import {serveOnlyIdeasTitled} from './serve-only-ideas-titled.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {graduateForGood} from './graduate-for-good.ts'
import {serveLooseEnds} from './serve-loose-ends.ts'
import {startGraduating} from './start-graduating.ts'
import {blockCopying} from './block-copying.ts'
import {LONG_KETTLE_HAND_OFF_BRIEF} from './long-kettle-hand-off-brief.ts'
import {renameShownIdea} from './rename-shown-idea.ts'
import {KETTLE_HAND_OFF_BRIEF} from './kettle-hand-off-brief.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_PROPOSAL_REASON} from './kettle-proposal-reason.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {buildKettle} from './build-kettle.ts'
import {callMcpTool} from './call-mcp-tool.ts'
import {MERGE_PROPOSAL_REASON} from './merge-proposal-reason.ts'
import {captureIdea} from './capture-idea.ts'
import {chooseFromProblemMenu} from './choose-from-problem-menu.ts'
import {getAddMore} from './get-add-more.ts'
import {getCoreStatementProposal} from './get-core-statement-proposal.ts'
import {getShownProblem} from './get-shown-problem.ts'
import {connectAgent} from './connect-agent.ts'
import {KETTLE_NOTE} from './kettle-note.ts'
import {readIdeaId} from './read-idea-id.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {logInAndCaptureIdeaWithAgentBrief} from './log-in-and-capture-idea-with-agent-brief.ts'
import {logInAndCaptureGraduatedIdea} from './log-in-and-capture-graduated-idea.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {logInAndCaptureRichIdea} from './log-in-and-capture-rich-idea.ts'
import {logInAndOpenProposedIdea} from './log-in-and-open-proposed-idea.ts'
import {logInAndProposeMerge} from './log-in-and-propose-merge.ts'
import {logInAndProposeOnTwoIdeas} from './log-in-and-propose-on-two-ideas.ts'
import {attachBuildingSet} from './attach-building-set.ts'
import {buildVillageBuilding} from './build-village-building.ts'
import {buildVillageIdea} from './build-village-idea.ts'
import {buildGrownVillageIdea} from './build-grown-village-idea.ts'
import {getVillageTimeline} from './get-village-timeline.ts'
import {buildRefutedVillageIdea} from './build-refuted-village-idea.ts'
import {selectVillageBuilding} from './select-village-building.ts'
import {holdBackFailingVillage} from './hold-back-failing-village.ts'
import {logInThroughFake} from './log-in.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {mergeIdeas} from './merge-ideas.ts'
import {openRequestWithWrongReturnAddress} from './open-request-with-wrong-return-address.ts'
import {proposeCoreStatement} from './propose-core-statement.ts'
import {addNote} from './add-note.ts'
import {openHistory} from './open-history.ts'
import {serveLongHistory} from './serve-long-history.ts'
import {LONG_KETTLE_NOTE} from './long-kettle-note.ts'
import {writeNote} from './write-note.ts'
import {randomSuffix} from './random-suffix.ts'
import {getAddAsNew} from './get-add-as-new.ts'
import {getNewProblem} from './get-new-problem.ts'
import {getProblemSearch} from './get-problem-search.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {writeNewProblem} from './write-new-problem.ts'
import {serveVillage} from './serve-village.ts'
import {REWRITTEN_KETTLE_HAND_OFF_BRIEF} from './rewritten-kettle-hand-off-brief.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {getCaptureArrow} from './get-capture-arrow.ts'

for (const scheme of ['dark', 'light'] as const) {
  test.describe(`in ${scheme} mode`, () => {
    test.beforeEach(async ({page}) => {
      // Each scan reads the whole page, and the Ideas list grows every run.
      test.slow()
      // Without motion nothing is scanned half faded in, like an opening dialog.
      await page.emulateMedia({colorScheme: scheme, reducedMotion: 'reduce'})
    })

    test('Log in, with each kind of reason, and Not let in pass the accessibility scan', async ({
      page
    }) => {
      await page.goto('/login')
      await expect(
        page.getByRole('link', {name: 'Log in with GitHub', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.goto('/login?reason=logged-out')
      await expect(page.getByRole('status')).toHaveText('You’re logged out.')
      await expectNoAxeViolations(page)
      await page.goto('/login?reason=expired')
      await expect(page.getByRole('status')).toHaveText(
        'You were logged out. Log in again to go back to where you were.'
      )
      await expectNoAxeViolations(page)
      await page.goto('/login?reason=github-unreachable')
      await expect(
        page.getByRole('link', {name: 'Try again with GitHub', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.goto('/not-allowed')
      await expect(
        page.getByText(
          'The owner of this Alexandria hasn’t let that account in.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.goto('/login')
      await logInThroughFake(page, {id: '20514'})
      await expect(
        page.getByRole('button', {name: 'Copy ID', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Copy ID', exact: true}).click()
      await expect(
        page.getByRole('button', {name: 'Copied', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the consent screen for an Agent, in each of its states, passes the accessibility scan', async ({
      page,
      request
    }) => {
      await page.goto(
        (
          await createAuthorizationRequest(request, {
            agentName: 'Example Agent',
            redirectUri: 'https://agents.example.co.uk/callback'
          })
        ).url
      )
      await logInThroughFake(page)
      await expect(
        page.getByRole('heading', {name: 'Connect Example Agent?', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.goto(
        (
          await createAuthorizationRequest(request, {
            agentName: 'Claude',
            redirectUri: 'https://claude-ai.login-helper.example/callback'
          })
        ).url
      )
      await expect(
        page.getByText(
          'This address belongs to login-helper.example, and that doesn’t fit the name “Claude”. Connect it only if you know it.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.goto(
        (
          await createAuthorizationRequest(request, {
            agentName:
              'Donaudampfschifffahrtsgesellschaftskapitän Research Companion for Idea Collections (Preview)',
            redirectUri: 'https://agents.research-companion.example/callback'
          })
        ).url
      )
      await expect(
        page.getByRole('button', {name: 'Connect this Agent', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.goto(
        (await createAuthorizationRequest(request, {agentName: null})).url
      )
      await expect(
        page.getByRole('heading', {
          name: 'Connect an Agent without a name?',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      const answerAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/consent', async (route) => {
        await answerAllowed.promise
        await route.abort()
      })
      await page
        .getByRole('button', {name: 'Don’t connect', exact: true})
        .click()
      await expect(
        page.getByRole('button', {name: 'Sending …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      answerAllowed.resolve(undefined)
      await expect(page.getByRole('alert')).toHaveText(
        'Your answer couldn’t be sent. Check your connection and answer again.'
      )
      await expectNoAxeViolations(page)
    })

    test('every end of a Connect Request passes the accessibility scan', async ({
      page,
      request,
      context
    }) => {
      await page.goto(
        (
          await createAuthorizationRequest(request, {
            agentName: 'Example Agent',
            redirectUri: 'https://agents.example.co.uk/callback'
          })
        ).url
      )
      await expect(
        page.getByText(
          'An Agent that calls itself “Example Agent” wants to connect, from example.co.uk. Log in first, then you decide.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.goto(
        (
          await createAuthorizationRequest(request, {
            agentName: 'Claude',
            redirectUri: 'https://claude-ai.login-helper.example/callback'
          })
        ).url
      )
      await expect(
        page.getByText(
          'An Agent that calls itself “Claude” wants to connect, from login-helper.example. That doesn’t fit the name. Log in first, then you decide.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      // The same waiting Agent beside a second message.
      await page.goto(`${page.url()}&reason=cancelled`)
      await expect(page.getByRole('status')).toHaveText(
        'You cancelled at GitHub. Nothing has changed.'
      )
      await expect(
        page.getByText(
          'An Agent that calls itself “Claude” wants to connect, from login-helper.example. That doesn’t fit the name. Log in first, then you decide.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.goto(page.url().replace('cancelled', 'other-browser'))
      await expect(page.getByRole('alert')).toHaveText(
        'That login was started in another browser. Log in again here.'
      )
      await expectNoAxeViolations(page)

      await page.goto(
        (await createAuthorizationRequest(request, {agentName: null})).url
      )
      await expect(
        page.getByText(
          'An Agent without a name wants to connect, from this device. Log in first, then you decide.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      // The request of the Agent just shown runs out together with the login.
      await page.route('**/api/interaction', (route) =>
        route.fulfill({status: 400, json: {}})
      )
      await page.goto(`${page.url()}&reason=too-late`)
      await expect(page.getByRole('alert')).toHaveText(
        'That login took longer than 10 minutes, and the request from Unnamed Agent has run out too. Log in, then start again from the Agent.'
      )
      await expectNoAxeViolations(page)
      await page.unroute('**/api/interaction')

      await page.goto('/login?reason=too-late&returnTo=%2Fconnect%2Flong-gone')
      await expect(page.getByRole('alert')).toHaveText(
        'That login took longer than 10 minutes, and the Agent’s request has run out too. Log in, then start again from the Agent.'
      )
      await expectNoAxeViolations(page)

      await page.goto('/connect/long-gone')
      await expect(
        page.getByRole('heading', {
          name: 'This Connect Request is no longer open',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.goto('/oauth/authorize?client_id=long-removed')
      await expect(
        page.getByRole('button', {name: 'Copy details', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByText('Technical details', {exact: true}).click()
      await expect(
        page.getByText('invalid_client', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await openRequestWithWrongReturnAddress(
        page,
        request,
        'Claude',
        'http://localhost:6274/oauth/callback'
      )
      await expect(
        page.getByText('Address it asked for', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.route('**/api/auth/broken-connect-request', (route) =>
        route.fulfill({
          json: {
            kind: 'other',
            error: 'invalid_request',
            description: 'unsupported response_type',
            agentKnown: true,
            agentName: 'Claude',
            returnAddress: null,
            time: '2026-12-25T14:32:08.000Z'
          }
        })
      )
      await page.goto('/broken-request')
      await expect(
        page.getByText(
          'Alexandria can’t work with what the Agent asked for. Nothing has been connected.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/auth/broken-connect-request')

      await page.goto('/broken-request?made=up')
      await expect(
        page.getByRole('link', {name: 'Open Alexandria', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      // Opening, held open.
      const interactionAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/interaction', async (route) => {
        await interactionAllowed.promise
        await route.abort()
      })
      await page.goto('/connect/long-gone')
      await expect(
        page.getByRole('heading', {
          name: 'Opening the Connect Request',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      interactionAllowed.resolve(undefined)
      await expect(
        page.getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/interaction')

      // Going back, held until it takes long.
      await page.goto((await createAuthorizationRequest(request)).url)
      await logInThroughFake(page)
      await expect(
        page.getByRole('heading', {name: 'Connect E2E Agent?', exact: true})
      ).toBeVisible()
      const consentUrl = page.url()
      await keepAgentFromAnswering(page)
      await page
        .getByRole('button', {name: 'Don’t connect', exact: true})
        .click()
      await expect(
        page.getByRole('heading', {
          name: '“E2E Agent” was not connected',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await expect(
        page.getByRole('button', {name: 'Continue to the Agent', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/e2e-agent-callback?**')

      await page.goto(consentUrl)
      await expect(
        page.getByRole('heading', {
          name: 'You already answered this request',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.clock.install()
      await page.goto(
        (
          await createAuthorizationRequest(request, {
            agentName: 'Fernschreiber',
            redirectUri: 'com.example.fernschreiber:/connected'
          })
        ).url
      )
      await page
        .getByRole('button', {name: 'Connect Fernschreiber', exact: true})
        .click()
      await expect(
        page.getByRole('button', {
          name: 'Open Fernschreiber again',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      // The code in the app's link lasts 60 seconds.
      await page.clock.fastForward(60_000)
      await expect(
        page.getByText(
          'Did it not open? Its link lasted 60 seconds and no longer works. Start again from the Agent.',
          {exact: true}
        )
      ).toBeVisible()
      await expect(
        page.getByRole('button', {
          name: 'Open Fernschreiber again',
          exact: true
        })
      ).toHaveCount(0)
      await expectNoAxeViolations(page)

      // Already connected: only the login to Alexandria is left, as on a
      // later day.
      const agent = await createAuthorizationRequest(request)
      await page.goto(agent.url)
      await page.unroute('**/e2e-agent-callback?**')
      await page
        .getByRole('button', {name: 'Connect E2E Agent', exact: true})
        .click()
      await page.waitForURL(({pathname}) =>
        ['/village', '/ideas'].includes(pathname)
      )
      const cookies = await context.cookies()
      await context.clearCookies()
      await context.addCookies(
        cookies.filter(({name}) => !name.startsWith('_'))
      )
      await keepAgentFromAnswering(page)
      await page.goto(
        (await createAuthorizationRequest(request, {clientId: agent.clientId}))
          .url
      )
      await expect(
        page.getByRole('heading', {
          name: '“E2E Agent” is already connected',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      // The answer is saved, but the way back doesn't open.
      await page.goto((await createAuthorizationRequest(request)).url)
      await page.route('**/oauth/authorize/*', (route) => route.abort())
      await page
        .getByRole('button', {name: 'Don’t connect', exact: true})
        .click()
      await expect(
        page.getByRole('heading', {name: 'Your answer is saved', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/oauth/authorize/*')

      await page.goto((await createAuthorizationRequest(request)).url)
      await expect(
        page.getByRole('heading', {name: 'Connect E2E Agent?', exact: true})
      ).toBeVisible()
      await page.route('**/connect/*/api/**', (route) =>
        route.fulfill({
          status: 400,
          contentType: 'application/problem+json',
          json: {title: 'Authorization not found', status: 400}
        })
      )
      await page
        .getByRole('button', {name: 'Connect E2E Agent', exact: true})
        .click()
      await expect(
        page.getByText(
          '“E2E Agent” waited longer than 10 minutes for your answer. Nothing has been connected. Start again from the Agent.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the Ideas screens pass the accessibility scan', async ({page}) => {
      const run = randomSuffix()
      const idea = `${KETTLE_STATEMENT} ${run}`
      const title = `${KETTLE_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      const form = await openCapture(page)
      await expectNoAxeViolations(page)
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await expectNoAxeViolations(page)
      await fillCaptureForm(form, {
        title: 'x'.repeat(61),
        coreStatement: 'x'.repeat(400)
      })
      await expect(form.getByText('61 / 60', {exact: true})).toBeVisible()
      await expect(form.getByText('400 / 500', {exact: true})).toBeVisible()
      await expectNoAxeViolations(page)

      await fillCaptureForm(form, {title, coreStatement: idea})
      await getAddMore(form).click()
      await form
        .getByRole('button', {name: 'Add a Question', exact: true})
        .click()
      await expect(form.getByLabel('Question 1', {exact: true})).toBeFocused()
      await page.keyboard.type(`${KETTLE_QUESTION} ${run}`)
      await form
        .getByRole('button', {name: 'Add an Assumption', exact: true})
        .click()
      await expect(form.getByLabel('Assumption 1', {exact: true})).toBeFocused()
      await page.keyboard.type(`${KETTLE_ASSUMPTION} ${run}`)
      await form
        .getByRole('button', {
          name: 'Small One person or a small team',
          exact: true
        })
        .click()
      const secondAssumption = form.getByLabel('Assumption 2', {exact: true})
      await form
        .getByRole('button', {name: 'Add another Assumption', exact: true})
        .click()
      await secondAssumption.fill('x'.repeat(301))
      await secondAssumption.press('Tab')
      await expect(form.getByText('301 / 300', {exact: true})).toBeVisible()
      await expectNoAxeViolations(page)
      await secondAssumption.fill('')
      await form
        .getByRole('button', {name: 'Link a Problem', exact: true})
        .click()
      await expectNoAxeViolations(page)

      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await expect(
        getMessage(page, `“${title}” is captured as a Spark`)
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await expectCapturedIdea(page, title)
      await page.getByRole('link', {name: title, exact: true}).click()
      await expect(
        page.getByRole('heading', {name: title, exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page
        .getByRole('button', {
          name: `Answer: ${KETTLE_QUESTION} ${run}`,
          exact: true
        })
        .click()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()
      await openRow(page, 'Assumptions')
      await chooseForEntry(
        page,
        `${KETTLE_ASSUMPTION} ${run}`,
        'Change state or note'
      )
      await expectNoAxeViolations(page)
    })

    test('the capture form passes the accessibility scan with a taken Title, while it saves, when it failed and on the phone', async ({
      page
    }) => {
      const run = randomSuffix()
      const takenTitle = `${KETTLE_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, takenTitle, `${KETTLE_STATEMENT} ${run}`)
      await page.setViewportSize({width: 390, height: 780})
      const form = await openCapture(page)
      await fillCaptureForm(form, {
        title: takenTitle,
        coreStatement: `A second kettle ${run}`,
        ideaType: 'Other'
      })
      await expect(
        form.getByRole('button', {name: 'Look at it', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await form.getByLabel('Title', {exact: true}).fill(`Second kettle ${run}`)
      const saveAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/ideas', async (route) => {
        await saveAllowed.promise
        await route.abort()
      })
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await expect(
        form.getByRole('button', {name: 'Capturing …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      saveAllowed.resolve(undefined)
      await expect(
        form.getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the message while a closed form is captured and the form on a very low screen with the Title of a merged Idea pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      const form = await openCapture(page)
      const saveAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/ideas', async (route) => {
        if (route.request().method() === 'POST') await saveAllowed.promise
        await route.continue()
      })
      await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await form.getByRole('button', {name: 'Close', exact: true}).click()
      await expect(
        getMessage(page, `Still capturing “${title}” …`)
      ).toBeVisible()
      await expectNoAxeViolations(page)
      saveAllowed.resolve(undefined)
      await expect(
        getMessage(page, `“${title}” is captured as a Spark`)
      ).toBeVisible()
      await page.unroute('**/api/ideas')

      const teapot = `Self-warming teapot ${run}`
      const merged = `Warm tea set ${run}`
      await captureIdea(page, teapot, `A teapot that stays warm ${run}`)
      await mergeIdeas(page, {
        titles: [title, teapot],
        merged,
        coreStatement: `Tea things that stay warm ${run}`
      })
      await page.goto('/problems')
      await page.setViewportSize({width: 640, height: 320})
      const second = await openCapture(page)
      await second.getByLabel('Title', {exact: true}).fill(title)
      await expect(
        second.getByRole('button', {
          name: `Look at “${merged}”, which it was merged into`,
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the capture form passes the accessibility scan with a linked Problem, without the Problems, after an ended session and when a lost try was saved', async ({
      page,
      context
    }) => {
      const run = randomSuffix()
      const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      await page.goto('/problems')
      await addProblem(page, problem)
      const form = await openCapture(page)
      const more = getAddMore(form)
      const linkProblem = form.getByRole('button', {
        name: 'Link a Problem',
        exact: true
      })
      await more.click()
      await linkProblem.click()
      await form
        .getByRole('button')
        .filter({has: page.getByText(problem, {exact: true})})
        .click()
      await expect(
        form.getByRole('list', {name: 'Linked Problems', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await more.click()
      await page.route('**/api/problems', (route) => route.abort())
      await more.click()
      await expect(
        form.getByText(
          'The Problems can’t be loaded right now. You can link one later on the Idea’s page.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await fillCaptureForm(form, {
        title: `${KETTLE_TITLE} ${run}`,
        coreStatement: KETTLE_STATEMENT
      })
      // Every answer to a logged-in request sets the session cookie again.
      await page.waitForLoadState('networkidle')
      await context.clearCookies()
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await logInThroughFake(page)
      await expect(form.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)

      await page.route('**/api/ideas', async (route) => {
        if (route.request().method() === 'POST') await route.fetch()
        await route.abort()
      })
      await form
        .getByRole('button', {name: 'Log in and capture', exact: true})
        .click()
      const tryAgain = form.getByRole('button', {
        name: 'Try again',
        exact: true
      })
      await expect(tryAgain).toBeVisible()
      await page.unroute('**/api/ideas')
      await form.getByLabel('Title', {exact: true}).fill(`Second kettle ${run}`)
      await tryAgain.click()
      await expect(
        form.getByRole('link', {name: 'Look at it in a new tab', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a new Problem in the capture form passes the accessibility scan in the search, while it is written, similar to others, with errors, unfinished, linked, added without its Idea and for a Problem', async ({
      page
    }) => {
      const run = randomSuffix()
      const existing = `Cold ${run}tea`
      const problem = `${run}forgotten ${run}tea`
      await logInAndOpenIdeas(page)
      await page.goto('/problems')
      await addProblem(page, `Lukewarm ${run}tea`)
      await addProblem(page, existing)
      await getShownProblem(page, existing)
        .getByRole('button', {name: 'Capture an Idea for this', exact: true})
        .click()
      const form = page.getByRole('dialog', {
        name: 'Capture an Idea',
        exact: true
      })
      await fillCaptureForm(form, {
        title: `${KETTLE_TITLE} ${run}`,
        coreStatement: KETTLE_STATEMENT
      })
      await expectNoAxeViolations(page)

      await getAddMore(form).click()
      await form
        .getByRole('button', {name: 'Link another Problem', exact: true})
        .click()
      await getProblemSearch(form).fill(`${problem} zzz`)
      await expect(getAddAsNew(form, `${problem} zzz`)).toBeVisible()
      await expectNoAxeViolations(page)
      await getAddAsNew(form, `${problem} zzz`).click()
      const fields = getNewProblem(form)
      await expect(
        fields.getByRole('button', {
          name: `Link Lukewarm ${run}tea instead`,
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      const title = fields.getByLabel('Title', {exact: true})
      await title.fill(existing)
      await fields
        .getByRole('button', {name: 'Add and link', exact: true})
        .click()
      await expect(fields.getByRole('alert')).toHaveCount(2)
      await expectNoAxeViolations(page)

      await title.fill(problem)
      await fields
        .getByRole('button', {name: 'Back to the search', exact: true})
        .click()
      const capture = form.getByRole('button', {name: 'Capture', exact: true})
      await capture.click()
      await expect(form.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 390, height: 780})
      await expectNoAxeViolations(page)
      await form.getByRole('button', {name: 'Continue', exact: true}).click()
      await fields.getByLabel('Statement', {exact: true}).fill(KETTLE_PROBLEM)
      await expectNoAxeViolations(page)
      await fields
        .getByRole('button', {name: 'Add and link', exact: true})
        .click()
      const change = form.getByRole('button', {
        name: `Change ${problem}`,
        exact: true
      })
      await expect(change).toBeVisible()
      await expectNoAxeViolations(page)
      await change.click()
      await expect(getNewProblem(form, 'Change the new Problem')).toBeVisible()
      await expectNoAxeViolations(page)

      await refusePosts(page, '**/api/problems')
      await capture.click()
      await expect(form.getByRole('alert')).toContainText(
        'The Idea was not captured'
      )
      await expectNoAxeViolations(page)
      await page.unroute('**/api/problems')
      await refusePosts(page, '**/api/ideas')
      await form.getByRole('button', {name: 'Try again', exact: true}).click()
      await expect(form.getByRole('alert')).toContainText(
        'The new Problem is added'
      )
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas')
      await form.getByRole('button', {name: 'Try again', exact: true}).click()
      await expect(
        page.getByRole('button', {
          name: 'Capture another for this Problem',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a new Problem whose answer was lost, and that was added before a change, pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const problem = `${run}forgotten ${run}tea`
      await logInAndOpenIdeas(page)
      const form = await openCapture(page)
      await fillCaptureForm(form, {
        title: `${KETTLE_TITLE} ${run}`,
        coreStatement: KETTLE_STATEMENT
      })
      await writeNewProblem(form, problem)
      await page.route('**/api/problems', async (route) => {
        if (route.request().method() === 'POST') await route.fetch()
        await route.abort()
      })
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await expect(form.getByRole('alert')).toContainText(
        `Alexandria didn’t answer, so “${problem}” may not be added`
      )
      await expectNoAxeViolations(page)
      await page.unroute('**/api/problems')
      await form
        .getByRole('button', {name: `Change ${problem}`, exact: true})
        .click()
      await getNewProblem(form, 'Change the new Problem')
        .getByLabel('Title', {exact: true})
        .fill(`${problem} again`)
      await form.getByRole('button', {name: 'Try again', exact: true}).click()
      await expect(
        form.getByRole('link', {name: 'Look at it in a new tab', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a new Problem that fails after another one was added, and one whose statement changed after it was added, pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const added = `${run}forgotten ${run}tea`
      const failing = `Dark ${run}hall`
      await logInAndOpenIdeas(page)
      const form = await openCapture(page)
      await fillCaptureForm(form, {
        title: `${KETTLE_TITLE} ${run}`,
        coreStatement: KETTLE_STATEMENT
      })
      await writeNewProblem(form, added)
      await form
        .getByRole('button', {name: 'Link another Problem', exact: true})
        .click()
      await getProblemSearch(form).fill(failing)
      await getAddAsNew(form, failing).click()
      const fields = getNewProblem(form)
      await fields.getByLabel('Statement', {exact: true}).fill(KETTLE_PROBLEM)
      await fields
        .getByRole('button', {name: 'Add and link', exact: true})
        .click()
      await page.route('**/api/problems', (route) =>
        route.request().postData()?.includes(failing)
          ? route.fulfill({status: 429, json: {}})
          : route.fallback()
      )
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await expect(form.getByRole('alert')).toHaveText(
        `“${failing}” was not added, because Alexandria can’t be reached, and the Idea was not captured, but “${added}” is added. Everything you typed is still here.`
      )
      await expectNoAxeViolations(page)

      await page.unroute('**/api/problems')
      await page.route('**/api/problems', async (route) => {
        if (route.request().method() === 'POST') await route.fetch()
        await route.abort()
      })
      const tryAgain = form.getByRole('button', {
        name: 'Try again',
        exact: true
      })
      await tryAgain.click()
      await expect(form.getByRole('alert')).toContainText('may not be added')
      await page.unroute('**/api/problems')
      await form
        .getByRole('button', {name: `Change ${failing}`, exact: true})
        .click()
      await getNewProblem(form, 'Change the new Problem')
        .getByLabel('Statement', {exact: true})
        .fill('Nobody finds the switch')
      await tryAgain.click()
      const linkThatOne = form.getByRole('button', {
        name: 'Link that one',
        exact: true
      })
      await expect(linkThatOne).toBeVisible()
      await expectNoAxeViolations(page)

      await linkThatOne.click()
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await expect(form).toBeHidden()
    })

    test('related Ideas and Links pass the accessibility scan in the form, opened over it, on the phone and in the search', async ({
      page
    }) => {
      const run = randomSuffix()
      const kettle = `${KETTLE_TITLE} ${run}`
      const teapot = `Self-warming teapot ${run}`
      const merged = `Warm tea set ${run}`
      const lamp = `Bedtime lamp ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
      await captureIdea(page, teapot, `A teapot that stays warm ${run}`)
      await captureIdea(page, lamp, `It dims at bedtime ${run}`)
      await mergeIdeas(page, {
        titles: [kettle, teapot],
        merged,
        coreStatement: `Tea things that stay warm ${run}`
      })
      const form = await openCapture(page)
      await form.getByLabel('Title', {exact: true}).fill(`Second ${kettle}`)
      const related = getRelatedIdea(form, merged)
      await expect(related).toBeVisible()
      await expectNoAxeViolations(page)

      await related.click()
      const opened = getOpenedIdea(page, merged)
      await expect(opened).toBeVisible()
      await expectNoAxeViolations(page)
      await getLinkTypeButton(opened, 'Builds On').click()
      await expect(opened).toBeHidden()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 390, height: 520})
      await related.click()
      await expect(
        opened.getByRole('button', {name: 'Remove the Link', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.goBack()
      // Now only the merged Idea and the lamp share a word with it.
      await form.getByLabel('Title', {exact: true}).fill(`Idea ${run}`)
      await expect(
        form.getByRole('button', {name: '2 related Ideas', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await getAddMore(form).click()
      await form
        .getByRole('button', {name: 'Link another Idea', exact: true})
        .click()
      const search = form.getByRole('searchbox', {
        name: 'Which Idea is it linked to?',
        exact: true
      })
      await search.fill(run)
      const matches = form.getByRole('list', {
        name: 'Which Idea is it linked to?',
        exact: true
      })
      await matches
        .getByRole('button')
        .filter({has: page.getByText(lamp, {exact: true})})
        .click()
      await expect(getLinkTypeButton(matches, 'Conflicts With')).toBeVisible()
      await expectNoAxeViolations(page)
      await search.fill('No such Idea')
      await expect(matches).toBeHidden()
      await expectNoAxeViolations(page)
    })

    test('the capture form passes the accessibility scan while the other Ideas load and without them, and so does the message about a missing Link', async ({
      page
    }) => {
      const run = randomSuffix()
      const kettle = `${KETTLE_TITLE} ${run}`
      // Shares only the suffix with the kettle and with nothing else.
      const newIdea = `Idea ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
      const loadAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/ideas', async (route) => {
        await loadAllowed.promise
        await route.abort()
      })
      const form = await openCapture(page)
      await getAddMore(form).click()
      await expect(
        form.getByText('Looking for similar Ideas …', {exact: true})
      ).toBeVisible()
      await form
        .getByRole('button', {name: 'Link an Idea', exact: true})
        .click()
      await expect(
        form.getByText('Loading the Ideas', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      loadAllowed.resolve(undefined)
      await expect(
        form.getByText(
          'The other Ideas can’t be loaded right now. You can add Links later on the Idea’s page.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas')
      await page.keyboard.press('Escape')

      await openCapture(page)
      await fillCaptureForm(form, {
        title: newIdea,
        coreStatement: `What it is ${run}`
      })
      await getRelatedIdea(form, kettle).click()
      await getLinkTypeButton(getOpenedIdea(page, kettle), 'Builds On').click()
      await page.route('**/api/ideas/*/links', (route) => route.abort())
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await expect(
        getMessage(
          page,
          `“${newIdea}” is captured, but not linked to “${kettle}”`
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the capture form passes the accessibility scan with Ideas captured just now, without any other Idea and when a lost try has no Links', async ({
      page
    }) => {
      const run = randomSuffix()
      const kettle = `${KETTLE_TITLE} ${run}`
      const newIdea = `Idea ${run}`
      await logInAndOpenIdeas(page)
      const form = await openCapture(page)
      await fillCaptureForm(form, {
        title: kettle,
        coreStatement: `${KETTLE_STATEMENT} ${run}`
      })
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      await getMessage(page, `“${kettle}” is captured as a Spark`)
        .getByRole('button', {name: 'Capture another', exact: true})
        .click()
      const row = getRelatedIdea(form, kettle)
      await expect(
        row.getByText('Captured just now', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await row.click()
      await getLinkTypeButton(getOpenedIdea(page, kettle), 'Builds On').click()
      await fillCaptureForm(form, {
        title: newIdea,
        coreStatement: `What it is ${run}`
      })
      await page.route('**/api/ideas', async (route) => {
        if (route.request().method() === 'POST') await route.fetch()
        await route.abort()
      })
      await form.getByRole('button', {name: 'Capture', exact: true}).click()
      const tryAgain = form.getByRole('button', {
        name: 'Try again',
        exact: true
      })
      await expect(tryAgain).toBeVisible()
      await page.unroute('**/api/ideas')
      await form.getByLabel('Title', {exact: true}).fill(`Changed ${newIdea}`)
      await tryAgain.click()
      await expect(form.getByRole('alert')).toContainText('without its Links')
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')

      await page.route('**/api/ideas', (route) => route.fulfill({json: []}))
      await page.route('**/api/problems', (route) => route.fulfill({json: []}))
      await openCapture(page)
      await getAddMore(form).click()
      await form
        .getByRole('button', {name: 'Link an Idea', exact: true})
        .click()
      await expect(
        form.getByText('There is no other Idea yet.', {exact: true})
      ).toBeVisible()
      await form
        .getByRole('button', {name: 'Link a Problem', exact: true})
        .click()
      await expect(
        form.getByText('There are no Problems yet.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea opened over the form passes the accessibility scan with Problems and open Questions, and as a merged original', async ({
      page
    }) => {
      const run = randomSuffix()
      const kettle = buildKettle(run)
      const teapot = `Self-warming teapot ${run}`
      await logInAndCaptureRichIdea(page, kettle)
      const ideaId = new URL(page.url()).pathname.split('/').at(-1) ?? ''
      const address = `/ideas(sheet:capture/ideas/${ideaId})`
      await page.goto(address)
      const opened = getOpenedIdea(page, kettle.title)
      await expect(opened.getByText('1 open', {exact: true})).toBeVisible()
      await expectNoAxeViolations(page)

      await page.goto('/ideas')
      await captureIdea(page, teapot, `A teapot that stays warm ${run}`)
      await mergeIdeas(page, {
        titles: [kettle.title, teapot],
        merged: `Warm tea set ${run}`,
        coreStatement: `Tea things that stay warm ${run}`
      })
      await page.goto(address)
      await expect(
        opened.getByText(
          `It was merged into “Warm tea set ${run}”, so it can’t be linked.`,
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea opened over the form passes the accessibility scan while it loads, when it is gone and when it can’t be loaded', async ({
      page
    }) => {
      await logInAndOpenIdeas(page)
      const readAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/ideas/gone', async (route) => {
        await readAllowed.promise
        await route.fallback()
      })
      await page.goto('/ideas(sheet:capture/ideas/gone)')
      await expect(
        page.getByRole('dialog', {name: 'Loading the Idea', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      readAllowed.resolve(undefined)
      await expect(
        page.getByRole('dialog', {name: 'This Idea is gone', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.route('**/api/ideas/gone', (route) => route.abort())
      await page.reload()
      await expect(
        page.getByRole('dialog', {
          name: 'This Idea can’t be loaded right now',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the parts of an Idea pass the accessibility scan closed, open, with every form, and on a narrow phone', async ({
      page
    }) => {
      const run = randomSuffix()
      const kettle = buildKettle(run)
      await logInAndCaptureRichIdea(page, kettle)
      await page.reload()
      await expect(
        page.getByRole('button', {name: 'Questions', exact: true})
      ).toHaveAttribute('aria-expanded', 'false')
      await expectNoAxeViolations(page)

      for (const row of [
        'Problems',
        'Scale',
        'Questions',
        'Assumptions',
        'First Step',
        'Notes',
        'Links'
      ]) {
        await openRow(page, row)
      }
      await expectNoAxeViolations(page)

      for (const name of [
        `More for ${kettle.problem}`,
        'More for the First Step',
        `More for “${KETTLE_ASSUMPTION}”`
      ]) {
        await page.getByRole('button', {name, exact: true}).click()
        await expect(page.getByRole('menu')).toBeVisible()
        await expectNoAxeViolations(page)
        await page.keyboard.press('Escape')
      }

      await page
        .getByRole('button', {
          name: `More for “${KETTLE_QUESTION}”`,
          exact: true
        })
        .click()
      await expect(
        page.getByRole('menuitem', {name: 'Reword', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('menuitem', {name: 'Reword', exact: true}).click()
      await page
        .getByRole('button', {
          name: `Answer: ${LONG_KETTLE_QUESTION}`,
          exact: true
        })
        .click()
      await page
        .getByRole('button', {name: 'Ask a Question', exact: true})
        .click()
      await chooseForEntry(page, KETTLE_ASSUMPTION, 'Reword')
      await page
        .getByRole('button', {name: 'Add an Assumption', exact: true})
        .click()
      await chooseForFirstStep(page, 'Rewrite')
      await page
        .getByRole('button', {name: 'Link a Problem', exact: true})
        .click()
      await page
        .getByRole('button', {name: 'Write a Note', exact: true})
        .click()
      await page
        .getByRole('button', {name: 'Link another Idea', exact: true})
        .click()
      await chooseForIdea(page, 'Rename')
      await chooseForIdea(page, 'Rewrite the Core Statement')
      await chooseForIdea(page, 'Change the Idea Type')
      await page.getByRole('radio', {name: 'Other', exact: true}).check()
      await expect(
        page.getByRole('button', {name: 'Change Idea Type', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.setViewportSize({width: 320, height: 700})
      await expectNoSidewaysScroll(page)
      await expectNoAxeViolations(page)
    })

    test('the Notes and the History of an Idea pass the accessibility scan, long and short, and on a narrow phone', async ({
      page
    }) => {
      const run = randomSuffix()
      await openNewIdea(page, run)
      for (const note of ['It sings', 'It hums', 'It whistles', KETTLE_NOTE]) {
        await addNote(page, note)
      }
      await writeNote(page, LONG_KETTLE_NOTE)
      await page.getByRole('button', {name: 'Add Note', exact: true}).click()
      await expect(
        page.getByRole('button', {name: 'Show all', exact: true})
      ).toBeVisible()
      await expect(
        page.getByRole('button', {name: 'Show 2 older Notes', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      const history = await openHistory(page)
      await expect(history.getByRole('listitem')).toHaveCount(1)
      await expectNoAxeViolations(page)

      await serveLongHistory(page, 60)
      await page.reload()
      await openHistory(page)
      await expect(
        history.getByRole('button', {
          name: 'Show 25 older changes',
          exact: true
        })
      ).toBeVisible()
      await history.getByText('Asked a Question', {exact: true}).first().click()
      await expectNoAxeViolations(page)
      for (const name of ['Show 25 older changes', 'Show 10 older changes']) {
        await history.getByRole('button', {name, exact: true}).click()
      }
      await expect(
        history.getByRole('heading', {name: 'Without a date', exact: true})
      ).toBeVisible()
      await history.getByText('Captured the Idea', {exact: true}).click()
      await expectNoAxeViolations(page)
      await history.getByRole('button', {name: 'Agents', exact: true}).click()
      await expect(
        history.getByRole('listitem').getByText('You', {exact: true})
      ).toHaveCount(0)
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 320, height: 700})
      await expectNoSidewaysScroll(page)
      await expectNoAxeViolations(page)
    })

    test('an Idea passes the accessibility scan while a change is saved, when it was not saved, with a draft that came back or was discarded, and with a long answer', async ({
      page
    }) => {
      const run = randomSuffix()
      const question = `${KETTLE_QUESTION} ${run}`
      await openNewIdea(page, run)
      await askQuestion(page, question)
      await page
        .getByRole('button', {name: `Answer: ${question}`, exact: true})
        .click()
      await page
        .getByRole('textbox', {name: `Answer: ${question}`, exact: true})
        .fill('Everyone in a shared flat drinks tea. '.repeat(20))
      await page.getByRole('button', {name: 'Save answer', exact: true}).click()
      const showAll = page.getByRole('button', {name: 'Show all', exact: true})
      await expect(showAll).toBeVisible()
      await expectNoAxeViolations(page)
      await showAll.click()
      await expect(
        page.getByRole('button', {name: 'Show less', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      const row = await openRow(page, 'First Step')
      const write = row.getByRole('button', {
        name: 'Write the First Step',
        exact: true
      })
      const firstStep = row.getByRole('textbox', {
        name: 'First Step',
        exact: true
      })
      const save = row.getByRole('button', {
        name: 'Save First Step',
        exact: true
      })
      await page.route('**/api/ideas/*/first-step', (route) =>
        route.fulfill({status: 500})
      )
      await write.click()
      await firstStep.fill(KETTLE_FIRST_STEP)
      await save.click()
      await expect(
        row.getByText(
          'The change was not saved. What you wrote is still here.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 320, height: 700})
      await expectNoSidewaysScroll(page)
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})
      await page.unroute('**/api/ideas/*/first-step')

      await firstStep.press('Escape')
      await page.reload()
      await openRow(page, 'First Step')
      await write.click()
      await expect(
        row.getByText(
          'This is what you wrote earlier. The one concrete action that starts the work.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await row.getByRole('button', {name: 'Cancel', exact: true}).click()
      await expect(
        getMessage(page, 'Text discarded').getByRole('button', {
          name: 'Undo',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      let releaseSave = (): void => undefined
      const saveHeld = new Promise<void>((resolve) => {
        releaseSave = resolve
      })
      await page.route('**/api/ideas/*/first-step*', async (route) => {
        await saveHeld
        await route.continue()
      })
      await write.click()
      await firstStep.fill(KETTLE_FIRST_STEP)
      await save.click()
      await expect(
        row.getByRole('button', {name: 'Saving …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      releaseSave()
      await expect(getMessage(page, 'First Step saved')).toBeVisible()
      await page.unroute('**/api/ideas/*/first-step*')

      let releaseClearing = (): void => undefined
      const clearingHeld = new Promise<void>((resolve) => {
        releaseClearing = resolve
      })
      await page.route('**/api/ideas/*/first-step*', async (route) => {
        await clearingHeld
        await route.continue()
      })
      await chooseForFirstStep(page, 'Clear')
      await expect(getMessage(page, 'Saving …')).toBeVisible()
      await expectNoAxeViolations(page)
      releaseClearing()
      await expect(getMessage(page, 'First Step cleared')).toBeVisible()

      await page.route('**/api/ideas/*/questions/*/blocking', (route) =>
        route.fulfill({status: 500})
      )
      await openRow(page, 'Questions')
      await chooseForEntry(
        page,
        question,
        'Mark Blocking Must be answered before the Idea can be Shaped'
      )
      await expect(
        page
          .getByRole('alert')
          .getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.route('**/api/ideas/*/building-set', (route) => route.abort())
      await chooseForIdea(page, 'Rewrite the Core Statement')
      await page
        .getByRole('textbox', {name: 'Core Statement', exact: true})
        .fill(`A kettle that listens ${run}`)
      await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
      await expect(
        page.getByRole('button', {name: 'Load again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea that an Agent changed meanwhile passes the accessibility scan where it says so', async ({
      page
    }) => {
      const run = randomSuffix()
      await openNewIdea(page, run)
      const elsewhere = await page.context().newPage()
      await elsewhere.goto(page.url())
      await saveFirstStep(elsewhere, KETTLE_FIRST_STEP)
      await addNote(elsewhere, KETTLE_NOTE)
      await elsewhere.close()

      await chooseForIdea(page, 'Rename')
      await page
        .getByRole('textbox', {name: 'Title', exact: true})
        .fill(`Remembering kettle ${run}`)
      await page.getByRole('button', {name: 'Rename', exact: true}).click()
      await expect(
        page.getByRole('button', {name: 'Load the new version', exact: true})
      ).toBeVisible()
      await expect(
        page.getByRole('list', {name: 'What changed', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page
        .getByRole('button', {name: 'Load the new version', exact: true})
        .click()
      await expect(
        page.getByText('The Idea is up to date', {exact: true})
      ).toBeVisible()
      await expect(
        page.getByRole('textbox', {name: 'Title', exact: true})
      ).toHaveValue(`Remembering kettle ${run}`)
      await expectNoAxeViolations(page)
    })

    test('a Proposal, its edit and reject forms and what follows a decision pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      await logInAndOpenProposedIdea(
        page,
        {
          coreStatement: `A kettle that learns how you take tea ${run}`,
          reason: KETTLE_PROPOSAL_REASON
        },
        run
      )
      const proposal = getCoreStatementProposal(page)
      const approve = proposal.getByRole('button', {
        name: 'Approve',
        exact: true
      })
      await expect(approve).toBeVisible()
      await expectNoAxeViolations(page)

      await proposal
        .getByRole('button', {name: 'Reject …', exact: true})
        .click()
      await expectNoAxeViolations(page)
      await proposal.getByRole('button', {name: 'Cancel', exact: true}).click()
      await proposal
        .getByRole('button', {name: 'Edit first', exact: true})
        .click()
      await proposal
        .getByRole('textbox', {name: 'Core Statement', exact: true})
        .fill(`A kettle that listens ${run}`)
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')

      await page.route('**/api/proposals/*/approve', (route) =>
        route.fulfill({status: 500})
      )
      await approve.click()
      await expect(
        proposal.getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/proposals/*/approve')

      let releaseApproval: () => void = () => undefined
      const released = new Promise<void>((resolve) => {
        releaseApproval = resolve
      })
      await page.route('**/api/proposals/*/approve', async (route) => {
        await released
        await route.fulfill({
          status: 409,
          json: {type: 'about:blank', title: 'Proposal stale', status: 409}
        })
      })
      await page.route('**/api/ideas/*/proposals', (route) =>
        route.fulfill({json: []})
      )
      await approve.click()
      await expect(
        proposal.getByRole('button', {name: 'Approving …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      releaseApproval()
      await expect(
        page.getByRole('button', {
          name: 'Use it as the Core Statement',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Discard', exact: true}).click()

      await page.unroute('**/api/ideas/*/proposals')
      await page.reload()
      await expect(approve).toBeVisible()
      await page.route('**/api/ideas/*/proposals', (route) =>
        route.fulfill({json: []})
      )
      await approve.click()
      await expect(
        page.getByRole('button', {name: 'Close', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.unroute('**/api/ideas/*/proposals')
      await page.reload()
      await proposal
        .getByRole('button', {name: 'Reject …', exact: true})
        .click()
      await proposal
        .getByRole('textbox', {name: 'Reason', exact: true})
        .fill('Remembering is the point of it')
      await page.route('**/api/ideas/*/proposals', (route) =>
        route.fulfill({json: []})
      )
      await page.reload()
      await expect(
        page.getByRole('button', {name: 'Keep it as a Note', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Discard', exact: true}).click()

      await page.unroute('**/api/proposals/*/approve')
      await page.unroute('**/api/ideas/*/proposals')
      await page.reload()
      await approve.click()
      await expect(
        page.getByRole('button', {name: 'Restore old text', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a Proposal on a Graduated Idea passes the accessibility scan, closed and opened', async ({
      page
    }) => {
      const run = randomSuffix()
      await logInAndCaptureGraduatedIdea(page, {
        title: `${KETTLE_TITLE} ${run}`,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem: `${KETTLE_PROBLEM_TITLE} ${run}`
      })
      await proposeCoreStatement(page, {
        coreStatement: `A kettle that learns how you take tea ${run}`,
        reason: KETTLE_PROPOSAL_REASON
      })
      const line = getCoreStatementProposal(page).getByRole('button', {
        name: 'E2E Agent proposes a new Core Statement',
        exact: true
      })
      await expect(line).toBeVisible()
      await expectNoAxeViolations(page)

      await line.click()
      await expectNoAxeViolations(page)
    })

    test('the Proposals page and the marked Ideas pass the accessibility scan, filled and empty', async ({
      page
    }) => {
      const {kettle} = await logInAndProposeOnTwoIdeas(page, randomSuffix())
      await page.goto('/ideas')
      await expect(
        page.getByText('Proposal to decide', {exact: true})
      ).not.toHaveCount(0)
      await expectNoAxeViolations(page)

      await page.goto('/proposals')
      await expect(page.getByText(kettle.proposed, {exact: true})).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 390, height: 844})
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})

      await page.route('**/api/proposals?state=open', (route) =>
        route.fulfill({json: []})
      )
      await page.reload()
      await expect(
        page.getByText(
          'No Proposal waits for a decision. Agents add them when they see something to improve.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the Proposals page passes the accessibility scan while it loads and when it could not be loaded', async ({
      page
    }) => {
      await logInAndOpenIdeas(page)
      const proposalsAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/proposals?*', async (route) => {
        await proposalsAllowed.promise
        await route.abort()
      })
      await page.goto('/proposals')
      await expect(page.getByRole('main').getByRole('status')).toHaveText(
        'Loading'
      )
      await expectNoAxeViolations(page)
      proposalsAllowed.resolve(undefined)
      await expect(page.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)

      await page.route('**/api/ideas', (route) => route.abort())
      await page.reload()
      await expect(
        page.getByRole('heading', {
          name: 'The Proposals could not be loaded',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a proposed Merge on its Idea, its texts, its rejection and what stops its approval pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const {kettle, teapot, merged} = await logInAndProposeMerge(page, run)
      await showIdeaGroup(page, 'Spark')
      const teapotId = await readIdeaId(page, teapot)
      await page.getByRole('link', {name: kettle, exact: true}).click()
      const decide = page.getByRole('link', {
        name: `Compare and decide the Merge into “${merged}”`,
        exact: true
      })
      await expect(decide).toBeVisible()
      await expectNoAxeViolations(page)

      await decide.click()
      const approve = page.getByRole('button', {
        name: 'Approve Merge …',
        exact: true
      })
      await expect(approve).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 390, height: 844})
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})

      await page.getByRole('button', {name: 'Reject …', exact: true}).click()
      await page.route('**/api/proposals/*/reject', (route) => route.abort())
      await page
        .getByRole('button', {name: 'Reject for good', exact: true})
        .click()
      await expect(page.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()

      const asked = await page.request.post(
        `/api/ideas/${teapotId}/questions`,
        {data: {text: 'Who pours?', blocking: true, version: 1}}
      )
      expect(asked.ok()).toBe(true)
      await approve.click()
      await expect(page.getByRole('alert')).toContainText(
        'Nothing is merged yet.'
      )
      await expectNoAxeViolations(page)

      await approve.click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoAxeViolations(page)
      const approvalAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/proposals/*/approve', async (route) => {
        await approvalAllowed.promise
        await route.abort()
      })
      await page
        .getByRole('button', {name: 'Approve for good', exact: true})
        .click()
      await expect(
        page.getByRole('button', {name: 'Merging …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      approvalAllowed.resolve(undefined)
      await expect(
        page.getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.getByRole('button', {name: 'Edit first', exact: true}).click()
      await page.getByRole('textbox', {name: 'Title', exact: true}).fill(kettle)
      await page
        .getByRole('textbox', {name: 'Core Statement', exact: true})
        .fill('')
      await page
        .getByRole('button', {name: 'Approve this version …', exact: true})
        .click()
      await expect(
        page.getByText('One of the merged Ideas keeps this Title.', {
          exact: false
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a proposed Merge that is loading, could not be loaded, was overtaken or is gone passes the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const {kettle, teapot, merged} = await logInAndProposeMerge(page, run)
      await showIdeaGroup(page, 'Spark')
      const teapotId = await readIdeaId(page, teapot)
      await page.getByRole('link', {name: kettle, exact: true}).click()
      await page
        .getByRole('link', {
          name: `Compare and decide the Merge into “${merged}”`,
          exact: true
        })
        .click()
      await page.getByRole('button', {name: 'Edit first', exact: true}).click()
      await page
        .getByRole('textbox', {name: 'Title', exact: true})
        .fill(`Mine ${run}`)
      const expectNotice = async (name: string): Promise<void> => {
        await expect(
          page.getByRole('heading', {level: 1, name, exact: true})
        ).toBeVisible()
        await expectNoAxeViolations(page)
      }

      const ideasAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/ideas', async (route) => {
        await ideasAllowed.promise
        await route.abort()
      })
      await page.reload()
      await expect(page.getByRole('main').getByRole('status')).toHaveText(
        'Loading'
      )
      await expectNoAxeViolations(page)
      ideasAllowed.resolve(undefined)
      await expectNotice('This Merge could not be loaded')
      await page.unroute('**/api/ideas')

      await page.route('**/api/proposals*', (route) => route.abort())
      await page.reload()
      await expectNotice('This Proposal could not be loaded')
      await page.unroute('**/api/proposals*')

      const deleted = await page.request.delete(
        `/api/ideas/${teapotId}?version=1`
      )
      expect(deleted.ok()).toBe(true)
      await page.getByRole('button', {name: 'Try again', exact: true}).click()
      await expectNotice('This Proposal can no longer be decided')
      await page.setViewportSize({width: 390, height: 844})
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})
      await page
        .getByRole('button', {
          name: 'Use it in a Merge of your own',
          exact: true
        })
        .click()
      await expectNotice('Merge Ideas')

      await page.goto('/ideas/merge-proposals/unknown')
      await expectNotice('This Merge is gone')
    })

    test('a Merge by hand started from a Proposal, a Merge that overtakes an edited Proposal and a decided Proposal with a reason pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const {kettle, teapot, merged} = await logInAndProposeMerge(page, run)
      await showIdeaGroup(page, 'Spark')
      const ideaIds = [
        await readIdeaId(page, kettle),
        await readIdeaId(page, teapot)
      ]
      const {id} = await callMcpTool(
        page,
        await connectAgent(page),
        'propose_merge',
        {
          ideaIds,
          title: `Tray ${run}`,
          coreStatement: `A tray for both ${run}`,
          ideaType: 'business',
          reason: MERGE_PROPOSAL_REASON
        }
      )
      const address = `/ideas/merge-proposals/${String(id)}`
      await page.goto(address)
      await page
        .getByRole('button', {name: 'Merge these yourself', exact: true})
        .click()
      await expect(
        page.getByText(
          'Started from a Proposal. Change whatever you like. The Proposal stays open until you merge.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.goto(address)
      await page.getByRole('button', {name: 'Edit first', exact: true}).click()
      await page
        .getByRole('textbox', {name: 'Title', exact: true})
        .fill(`My tray ${run}`)
      await page.goto('/proposals')
      await page
        .getByRole('link')
        .filter({has: page.getByText(`Merge into “${merged}”`, {exact: true})})
        .click()
      await page
        .getByRole('button', {name: 'Approve Merge …', exact: true})
        .click()
      await expect(
        page.getByText(
          'You have an unfinished edit on it. The text stays, and you can use it in a Merge of your own.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.goto(address)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()
      await page.getByRole('button', {name: 'Reject …', exact: true}).click()
      await page
        .getByRole('textbox', {name: 'Reason', exact: true})
        .fill('A tray holds more than two')
      const rejected = await page.request.post(
        `/api/proposals/${String(id)}/reject`,
        {data: {}}
      )
      expect(rejected.ok()).toBe(true)
      await page
        .getByRole('button', {name: 'Reject for good', exact: true})
        .click()
      await expect(
        page.getByText('You rejected it.', {exact: true})
      ).toBeVisible()
      await expect(
        page.getByText('A tray holds more than two', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the Village with its controls passes the accessibility scan', async ({
      page
    }) => {
      await serveVillage(page, {buildings: [buildVillageBuilding()]})
      await logInAndOpenIdeas(page)
      await page.goto('/village')
      await expect(page.locator('canvas')).toBeVisible()
      await expect(
        page.getByRole('group', {name: 'View', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      // The controls move on the phone, and again when it is held sideways.
      await page.setViewportSize({width: 390, height: 844})
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 844, height: 390})
      await expectNoAxeViolations(page)
    })

    test('the card of a Building and the notes on the Village pass the accessibility scan', async ({
      page
    }) => {
      const home = {
        problemId: 'cold-tea',
        title: KETTLE_PROBLEM_TITLE,
        position: {x: 0, z: 0}
      }
      const refuted = buildVillageBuilding({
        ideaId: 'refuted',
        title: `Refuted ${KETTLE_TITLE}`,
        homeProblemId: home.problemId
      })
      const movable = buildVillageBuilding({
        ideaId: 'movable',
        title: `Movable ${KETTLE_TITLE}`,
        position: {x: 4, z: 0}
      })
      const village = {neighbourhoods: [home], buildings: [refuted, movable]}
      await serveVillage(page, village, [
        buildRefutedVillageIdea(refuted),
        buildVillageIdea(movable, {missingRequirements: []})
      ])
      await page.route('**/api/proposals*', (route) =>
        route.fulfill({status: 503, json: {}})
      )
      await logInAndOpenIdeas(page)
      await page.goto('/village')
      await expect(
        page.getByText(
          'The Proposals could not be loaded, so Ideas with one are not marked.',
          {exact: true}
        )
      ).toBeVisible()
      for (const building of [refuted, movable]) {
        await selectVillageBuilding(page, building)
        await expectNoAxeViolations(page)
      }
      await page.setViewportSize({width: 390, height: 844})
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 844, height: 390})
      await expectNoAxeViolations(page)

      await openScreen(page, 'Problems')
      await serveVillage(page, {...village, buildings: [refuted]})
      await openScreen(page, 'Village')
      await expect(
        page.getByText(
          `“${movable.title}” was deleted, so its Building is gone.`,
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the timeline of the Village passes the accessibility scan, today and in the past, with a card and on the phone', async ({
      page
    }) => {
      const kettle = buildVillageBuilding()
      await serveVillage(page, {buildings: [kettle]}, [
        buildGrownVillageIdea(kettle, {captured: 20, explored: 10})
      ])
      await logInAndOpenIdeas(page)
      await page.goto('/village')
      const timeline = getVillageTimeline(page)
      await expect(timeline.getByText('needs you', {exact: true})).toBeVisible()
      await expectNoAxeViolations(page)

      await selectVillageBuilding(page, kettle)
      await timeline
        .getByRole('slider', {name: 'Date', exact: true})
        .press('ArrowLeft')
      await expect(
        timeline.getByRole('button', {name: 'Back to today', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 390, height: 844})
      await expectNoAxeViolations(page)
    })

    test('the messages of a Village that is loading, could not be loaded or has no Building yet pass the accessibility scan', async ({
      page
    }) => {
      const releaseVillage = await holdBackFailingVillage(page)
      await page.goto('/village')
      await logInThroughFake(page)
      await expect(page.getByRole('main').getByRole('status')).toHaveText(
        'Loading the Village'
      )
      await expectNoAxeViolations(page)

      releaseVillage()
      await expect(
        page.getByRole('heading', {
          name: 'The Village could not be loaded',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await serveVillage(page)
      await page.getByRole('button', {name: 'Try again', exact: true}).click()
      await expect(
        page.getByRole('heading', {
          name: 'Nothing stands here yet',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the Village without WebGL and the skip link pass the accessibility scan', async ({
      page
    }) => {
      await disableWebGl(page)
      await page.goto('/village')
      await logInThroughFake(page)
      await expect(
        page.getByRole('heading', {
          name: 'This browser can’t draw the Village',
          exact: true
        })
      ).toBeVisible()
      await page
        .getByRole('link', {name: 'Skip to list view', exact: true})
        .focus()
      await expectNoAxeViolations(page)
    })

    test('the open Account menu passes the accessibility scan, on the phone too', async ({
      page
    }) => {
      await logInAndOpenIdeas(page)
      await openAccountMenu(page)
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')

      await page.setViewportSize({width: 390, height: 800})
      await openAccountMenu(page)
      await expectNoAxeViolations(page)
    })

    test('the Idea list passes the accessibility scan with its groups, while searching and with no result, and on the phone with the menu and the filters open', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
      const search = page.getByRole('searchbox', {
        name: 'Search Ideas',
        exact: true
      })
      await expect(getIdeaGroup(page, 'Spark')).toHaveAttribute(
        'aria-pressed',
        'true'
      )
      await expectNoAxeViolations(page)

      await search.fill(run)
      await expect(
        page
          .getByRole('list', {name: 'All groups', exact: true})
          .getByRole('link', {name: title, exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await search.fill(`no idea is called this ${run}`)
      await expect(
        page.getByText('No Idea matches the search and filters.', {
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.setViewportSize({width: 390, height: 800})
      await page.getByRole('button', {name: 'Filters', exact: true}).click()
      await expect(
        page.getByRole('combobox', {name: 'Filter by Idea Type', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await getIdeaGroupMenu(page).click()
      await expect(
        page.getByRole('menuitemradio', {name: 'All groups 0', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the card with the next decision passes the accessibility scan with a Question, its form, a failure, what is missing and a Refuted Assumption, which marks its street too', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
      await logInAndCaptureExploredIdea(page, {
        title,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem
      })
      await addAssumption(page, KETTLE_ASSUMPTION)
      await markAssumption(
        page,
        KETTLE_ASSUMPTION,
        'Refuted',
        KETTLE_REFUTING_NOTE
      )
      await serveOnlyIdeasTitled(page, [title])
      const card = getNeedsYouCard(page, title)
      await page.goto('/ideas')
      await expect(
        card.getByRole('button', {name: 'Shelve', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 390, height: 844})
      await expect(
        card.getByRole('button', {name: 'Shelve', exact: true})
      ).toBeHidden()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})

      await page.goto('/problems')
      await page
        .getByRole('list', {name: 'Problems', exact: true})
        .getByRole('link', {name: problem, exact: true})
        .click()
      await expect(
        page.getByText('Assumption Refuted', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('link', {name: title, exact: true}).click()
      await askQuestion(page, KETTLE_QUESTION, {blocking: true})

      await page.goto('/ideas')
      const answer = card.getByRole('button', {name: 'Answer', exact: true})
      await expect(answer).toBeVisible()
      await expectNoAxeViolations(page)
      await answer.click()
      await page.route('**/questions/*/answer', (route) => route.abort())
      await card.getByRole('textbox').fill('The kitchen')
      await card.getByRole('button', {name: 'Save answer', exact: true}).click()
      await expect(card.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/questions/*/answer')
      await card.getByRole('button', {name: 'Save answer', exact: true}).click()
      await expect(getMessage(page, 'Answer saved')).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the card passes the accessibility scan with each form for what is missing and with the move', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      await openNewIdea(page, run)
      await askQuestion(page, KETTLE_QUESTION, {blocking: true})
      await serveOnlyIdeasTitled(page, [title])
      await page.goto('/ideas')
      const card = getNeedsYouCard(page, title)
      await card.getByRole('button', {name: 'Answer', exact: true}).click()
      await card.getByRole('textbox').fill('The kitchen')
      await card.getByRole('button', {name: 'Save answer', exact: true}).click()

      await card
        .getByRole('button', {name: 'Link a Problem', exact: true})
        .click()
      await expect(card.getByRole('searchbox')).toBeFocused()
      await expectNoAxeViolations(page)
      const problems = card.getByRole('group', {
        name: 'Link a Problem',
        exact: true
      })
      await problems.getByRole('listitem').first().getByRole('button').click()
      const move = card.getByRole('button', {
        name: 'Move to Explored',
        exact: true
      })
      await expect(move).toBeVisible()
      await expectNoAxeViolations(page)
      await move.click()
      await card
        .getByRole('button', {name: 'Choose the Scale', exact: true})
        .click()
      const scale = card.getByRole('group', {name: 'Scale', exact: true})
      await expect(scale).toBeVisible()
      await expectNoAxeViolations(page)
      await scale.getByRole('button').first().click()
      await card
        .getByRole('button', {name: 'Move to Shaped', exact: true})
        .click()
      await card
        .getByRole('button', {name: 'Write the First Step', exact: true})
        .click()
      await expect(card.getByRole('textbox')).toBeFocused()
      await expectNoAxeViolations(page)
      await card.getByRole('textbox').fill('Ask five tea drinkers')
      await card
        .getByRole('button', {name: 'Save First Step', exact: true})
        .click()
      await card
        .getByRole('button', {name: 'Move to Ready', exact: true})
        .click()
      await expect(
        card.getByRole('button', {name: 'Graduate …', exact: true})
      ).toBeVisible()
    })

    test('the card passes the accessibility scan while the Problems load, without them and when nothing on its Idea needs the person any more', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      await openNewIdea(page, run)
      await addAssumption(page, KETTLE_ASSUMPTION)
      await markAssumption(
        page,
        KETTLE_ASSUMPTION,
        'Refuted',
        KETTLE_REFUTING_NOTE
      )
      await askQuestion(page, KETTLE_QUESTION, {blocking: true})
      await serveOnlyIdeasTitled(page, [title])
      await page.goto('/ideas')
      const card = getNeedsYouCard(page, title)
      await card.getByRole('button', {name: 'Answer', exact: true}).click()
      await card.getByRole('textbox').fill('The kitchen')
      await card.getByRole('button', {name: 'Save answer', exact: true}).click()
      await card.getByRole('button', {name: 'Shelve', exact: true}).click()
      await expect(
        card.getByText('Done. Nothing here needs you any more.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      const other = `Bedtime lamp ${run}`
      await page.unroute('**/api/ideas')
      await page.goto('/ideas')
      await captureIdea(page, other, `A lamp that dims at bedtime ${run}`)
      await page.getByRole('link', {name: other, exact: true}).click()
      await askQuestion(page, KETTLE_QUESTION, {blocking: true})
      await serveOnlyIdeasTitled(page, [other])
      await page.goto('/ideas')
      const otherCard = getNeedsYouCard(page, other)
      await otherCard.getByRole('button', {name: 'Answer', exact: true}).click()
      await otherCard.getByRole('textbox').fill('The bedroom')
      await otherCard
        .getByRole('button', {name: 'Save answer', exact: true})
        .click()
      let failProblems = (): void => undefined
      const held = new Promise<void>((resolve) => {
        failProblems = resolve
      })
      await page.route('**/api/problems', async (route) => {
        await held
        await route.abort()
      })
      await otherCard
        .getByRole('button', {name: 'Link a Problem', exact: true})
        .click()
      await expect(
        otherCard.getByText('Loading the Problems', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      failProblems()
      await expect(
        otherCard.getByText('The Problems could not be loaded.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the card passes the accessibility scan with a Proposal on the phone, with one that was overtaken and with a decision that could not be shown', async ({
      page,
      context
    }) => {
      const {kettle, teapot} = await logInAndProposeOnTwoIdeas(
        page,
        randomSuffix()
      )
      await serveOnlyIdeasTitled(page, [kettle.title])
      await page.setViewportSize({width: 390, height: 844})
      await page.goto('/ideas')
      const card = getNeedsYouCard(page, kettle.title)
      await expect(
        card.getByRole('link', {name: 'Read and decide', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})
      await card.getByRole('button', {name: 'Edit first', exact: true}).click()
      await card.getByRole('textbox').fill('A kettle of one’s own')
      await expectNoAxeViolations(page)
      const elsewhere = await context.newPage()
      await elsewhere.goto('/proposals')
      await elsewhere
        .getByRole('link')
        .filter({
          has: elsewhere.getByText(`New Core Statement for “${kettle.title}”`, {
            exact: true
          })
        })
        .click()
      await elsewhere
        .getByRole('button', {name: 'Approve', exact: true})
        .click()
      await expect(
        elsewhere.getByRole('button', {name: 'Restore old text', exact: true})
      ).toBeVisible()
      await elsewhere.close()
      await card
        .getByRole('button', {name: 'Approve this version', exact: true})
        .click()
      await expect(
        card.getByRole('button', {
          name: 'Use it as the Core Statement',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.unroute('**/api/ideas')
      await serveOnlyIdeasTitled(page, [teapot.title])
      await page.goto('/ideas')
      const teapotCard = getNeedsYouCard(page, teapot.title)
      const approve = teapotCard.getByRole('button', {
        name: 'Approve',
        exact: true
      })
      await expect(approve).toBeVisible()
      await page.route('**/api/proposals?*', (route) => route.abort())
      await approve.click()
      await expect(
        teapotCard.getByRole('button', {name: 'Load again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the card with Proposals of both kinds, a Ready Idea and nothing to do passes the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const {kettle, teapot} = await logInAndProposeMerge(page, run)
      const ready = `${KETTLE_TITLE} ready ${run}`
      await logInAndCaptureReadyIdea(page, {
        title: ready,
        idea: `${KETTLE_STATEMENT} ready ${run}`,
        problem: `${KETTLE_PROBLEM_TITLE} ${run}`
      })
      const served = [kettle, teapot]
      await serveOnlyIdeasTitled(page, served)
      await page.goto('/ideas')
      const approve = page.getByRole('button', {
        name: 'Approve Merge …',
        exact: true
      })
      await expect(approve).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Reject …', exact: true}).click()
      await expect(page.getByLabel('Reason', {exact: true})).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()
      await page.getByRole('button', {name: 'Edit first', exact: true}).click()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()
      await page.route('**/api/proposals/*/approve', (route) => route.abort())
      await approve.click()
      await page
        .getByRole('button', {name: 'Approve for good', exact: true})
        .click()
      await expect(
        page.getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 390, height: 844})
      await expect(
        page.getByRole('link', {name: 'Read and decide', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})
      served.splice(0, 2, ready)
      await page.reload()
      await expect(
        page.getByRole('button', {name: 'Graduate …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('link', {name: ready, exact: true}).first().click()
      await proposeCoreStatement(page, {
        coreStatement: `${KETTLE_STATEMENT}, always ${run}`,
        reason: KETTLE_PROPOSAL_REASON
      })

      await page.goto('/ideas')
      const card = getNeedsYouCard(page, ready)
      await expect(
        card.getByRole('button', {name: 'Approve', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await card.getByRole('button', {name: 'Reject …', exact: true}).click()
      await expect(card.getByRole('textbox')).toBeVisible()
      await expectNoAxeViolations(page)
      served.length = 0
      await page.route('**/api/ideas', async (route) => {
        const response = await route.fetch()
        const ideas = (await response.json()) as {title: string}[]
        await route.fulfill({
          response,
          json: ideas
            .filter(({title}) => title === ready)
            .map((idea) => ({...idea, missingRequirements: ['first-step']}))
        })
      })
      await page.route('**/api/proposals?*', (route) =>
        route.fulfill({json: []})
      )
      await page.reload()
      await expect(
        page.getByRole('heading', {
          name: 'Nothing needs you right now',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a group of the Idea list without Ideas passes the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
      await serveOnlyIdeasTitled(page, [title])
      await page.reload()
      await getIdeaGroup(page, 'Ready').click()
      await expect(
        page.getByText('No Idea in “Ready” right now.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the Idea list passes the accessibility scan while it loads, when it could not be loaded and without Ideas', async ({
      page
    }) => {
      await logInAndOpenIdeas(page)
      await page.route('**/api/ideas', () => undefined)
      await page.reload()
      await expect(page.getByRole('main').getByRole('status')).toHaveText(
        'Loading the Ideas'
      )
      await expectNoAxeViolations(page)

      await page.unroute('**/api/ideas')
      await page.route('**/api/ideas', (route) => route.abort())
      await page.reload()
      await expect(
        page.getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.unroute('**/api/ideas')
      await page.route('**/api/ideas', (route) => route.fulfill({json: []}))
      await page.reload()
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'Capture your first Idea',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the Idea list with a filter and with Proposals that could not be loaded passes the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      await logInAndOpenIdeas(page)
      await captureIdea(
        page,
        `${KETTLE_TITLE} ${run}`,
        `${KETTLE_STATEMENT} ${run}`
      )
      await page.route('**/api/proposals?*', (route) => route.abort())
      await page.reload()
      await expect(
        page.getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await page
        .getByRole('combobox', {name: 'Filter by Idea Type', exact: true})
        .selectOption('Software')
      await expect(
        page.getByRole('button', {name: 'Clear filters', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea marked as changed by an Agent passes the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
      const ideaId = await readIdeaId(page, title)
      const accessToken = await connectAgent(page)
      const {version} = await callMcpTool(page, accessToken, 'get_idea', {
        ideaId
      })
      await callMcpTool(page, accessToken, 'add_note', {
        ideaId,
        text: `${KETTLE_NOTE} ${run}`,
        version
      })

      await page.goto('/ideas')
      await page
        .getByRole('searchbox', {name: 'Search Ideas', exact: true})
        .fill(run)
      await expect(
        page.getByText('new, changed by an Agent', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the Title form with a taken Title passes the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const takenTitle = `${KETTLE_TITLE} ${run}`
      const title = `Second kettle ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, takenTitle, `${KETTLE_STATEMENT} ${run}`)
      await captureIdea(page, title, `A second kettle ${run}`)
      await page.getByRole('link', {name: title, exact: true}).click()

      await chooseForIdea(page, 'Rename')
      await page
        .getByRole('textbox', {name: 'Title', exact: true})
        .fill(takenTitle)
      await page.getByRole('button', {name: 'Rename', exact: true}).click()
      await expect(
        page.getByText('Another Idea already has this Title.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a Shelved Idea and the Shelved group pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const idea = `${KETTLE_STATEMENT} ${run}`
      const title = `${KETTLE_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, title, idea)
      await page.getByRole('link', {name: title, exact: true}).click()
      await shelveSpark(page)
      await expect(
        page.getByRole('button', {name: 'Revive to Spark', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await getWayBack(page).click()
      await getIdeaGroup(page, 'Shelved').click()
      await expect(
        page.getByRole('list', {name: 'Shelved', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea with Links of every type passes the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      const linkedTitle = `Self-warming teapot ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
      await captureIdea(page, linkedTitle, `A teapot that stays warm ${run}`)
      await page.getByRole('link', {name: title, exact: true}).click()
      const links = await openRow(page, 'Links')
      await links
        .getByRole('button', {name: 'Link another Idea', exact: true})
        .click()
      await page.getByRole('button', {name: 'Add Link', exact: true}).click()
      await expect(
        page.getByText('Choose the Idea to link.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()

      for (const type of ['Builds On', 'Alternative To', 'Conflicts With']) {
        await addLink(page, type, linkedTitle)
        await expect(getLink(page, type, linkedTitle)).toBeVisible()
      }
      await expectNoAxeViolations(page)

      await page
        .getByRole('link', {name: linkedTitle, exact: true})
        .first()
        .click()
      await expect(
        page.getByRole('heading', {level: 1, name: linkedTitle, exact: true})
      ).toBeVisible()
      await openRow(page, 'Links')
      await expect(getLink(page, 'Built On By', title)).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a Merge by hand passes the accessibility scan while it loads, when it could not be loaded, with its errors, in the search and with what goes along', async ({
      page
    }) => {
      const run = randomSuffix()
      const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
      const {kettle, teapot} = await logInAndProposeMerge(page, run)
      const cup = `Heated cup ${run}`
      await captureIdea(page, cup, `${KETTLE_STATEMENT} ${run}`, 'Business')
      await openScreen(page, 'Problems')
      await addProblem(page, problem)
      await openScreen(page, 'Ideas')
      await page.getByRole('link', {name: teapot, exact: true}).click()
      await linkProblem(page, problem)
      await askQuestion(page, KETTLE_QUESTION, {blocking: true})
      await page.goto('/ideas')
      await showIdeaGroup(page, 'Spark')
      await page.getByRole('link', {name: kettle, exact: true}).click()
      await linkProblem(page, problem)
      await addAssumption(page, KETTLE_ASSUMPTION)
      await markAssumption(
        page,
        KETTLE_ASSUMPTION,
        'Refuted',
        KETTLE_REFUTING_NOTE
      )

      const loadAllowed = Promise.withResolvers<undefined>()
      await openMerge(page)
      await page.route('**/api/ideas', async (route) => {
        await loadAllowed.promise
        await route.abort()
      })
      await page.reload()
      await expect(page.getByText('Loading', {exact: true})).toBeAttached()
      await expectNoAxeViolations(page)
      loadAllowed.resolve(undefined)
      await expect(
        page.getByRole('heading', {
          name: 'This Merge could not be loaded',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas')
      await page.getByRole('button', {name: 'Try again', exact: true}).click()

      const search = page.getByRole('searchbox', {
        name: 'Search Ideas to merge',
        exact: true
      })
      await page
        .getByRole('button', {name: 'Merge Ideas …', exact: true})
        .click()
      await expect(
        page.getByText('Choose at least one more Idea.', {exact: true})
      ).toBeVisible()
      await expect(
        page.getByText('Give the new Idea a Title.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await search.fill(run)
      await expect(
        page.getByText('Already in this Merge', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await search.fill(`nothing ${run}`)
      await expect(
        page.getByText(`No Idea matches “nothing ${run}”.`, {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await addToMerge(page, teapot)
      await addToMerge(page, cup)
      await expect(
        page.getByText('Choose an Idea Type.', {exact: true})
      ).toBeVisible()
      const originals = page.getByRole('list', {
        name: '3 Ideas to merge',
        exact: true
      })
      await originals.getByText('1 open Question', {exact: true}).click()
      await originals.getByText('1 Assumption', {exact: true}).click()
      await expect(page.getByText('Refuted', {exact: true})).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a Merge by hand passes the accessibility scan in its confirmation, while it merges, when it was refused, unfinished and when it is gone, and so does the new Idea', async ({
      page
    }) => {
      const run = randomSuffix()
      const {kettle, teapot} = await logInAndProposeMerge(page, run)
      const cup = `Heated cup ${run}`
      const merged = `Warm tea set ${run}`
      await captureIdea(page, cup, `${KETTLE_STATEMENT} ${run}`, 'Business')
      const cupId = await readIdeaId(page, cup)
      await page.getByRole('link', {name: kettle, exact: true}).click()
      await openMerge(page)
      await addToMerge(page, teapot)
      await addToMerge(page, cup)

      await page.getByRole('radio', {name: 'Business', exact: true}).check()
      await page.getByLabel('Title', {exact: true}).fill(merged)
      await page
        .getByLabel('Core Statement', {exact: true})
        .fill(`Tea things that stay warm ${run}`)
      const submit = page.getByRole('button', {
        name: 'Merge 3 Ideas …',
        exact: true
      })
      const confirm = page.getByRole('button', {
        name: 'Merge for good',
        exact: true
      })
      await submit.click()
      await expect(
        page.getByText('Another open Proposal turns stale', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      const mergeAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/merges', async (route) => {
        await mergeAllowed.promise
        await route.abort()
      })
      await confirm.click()
      await expect(
        page.getByRole('button', {name: 'Merging …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      mergeAllowed.resolve(undefined)
      await expect(page.getByRole('alert')).toContainText(
        'so nothing was saved'
      )
      await expectNoAxeViolations(page)
      await page.unroute('**/api/merges')

      const renamed = await page.request.put(`/api/ideas/${cupId}/title`, {
        data: {title: `Warm ${cup}`, version: 1}
      })
      expect(renamed.ok()).toBe(true)
      await submit.click()
      await confirm.click()
      await expect(
        page.getByRole('button', {name: 'Load the new version', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      const retyped = await page.request.put(`/api/ideas/${cupId}/type`, {
        data: {ideaType: 'other', version: 2}
      })
      expect(retyped.ok()).toBe(true)
      await submit.click()
      await confirm.click()
      await expect(page.getByRole('alert')).toContainText('was left out')
      await expectNoAxeViolations(page)

      await page.setViewportSize({width: 390, height: 844})
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})
      await page
        .getByRole('link', {name: `Back to the Idea: ${kettle}`, exact: true})
        .click()
      await expect(
        page.getByRole('link', {name: 'Continue the Merge', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page
        .getByRole('link', {name: 'Continue the Merge', exact: true})
        .click()

      const cancel = page.getByRole('button', {name: 'Cancel', exact: true})
      await cancel.click()
      await getMessage(page, 'Merge discarded')
        .getByRole('button', {name: 'Undo', exact: true})
        .click()
      await page
        .getByRole('button', {name: 'Merge 2 Ideas …', exact: true})
        .click()
      await confirm.click()
      await expect(
        page.getByRole('heading', {level: 1, name: merged, exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.goto('/ideas/no-such-idea/merge')
      await expect(
        page.getByRole('heading', {name: 'This Merge is gone', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a Merge by hand passes the accessibility scan with Ideas of different types, with its confirmation on the phone, and when an Idea left it meanwhile', async ({
      page
    }) => {
      const run = randomSuffix()
      const kettle = `${KETTLE_TITLE} ${run}`
      const cup = `Heated cup ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
      await captureIdea(page, cup, `${KETTLE_STATEMENT} ${run}`, 'Business')
      const cupId = await readIdeaId(page, cup)
      await page.getByRole('link', {name: kettle, exact: true}).click()
      await openMerge(page)
      await addToMerge(page, cup)
      await expect(
        page.getByText('These Ideas have different types. Choose one.', {
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.getByRole('radio', {name: 'Business', exact: true}).check()
      await page.getByLabel('Title', {exact: true}).fill(`Warm tea set ${run}`)
      await page
        .getByLabel('Core Statement', {exact: true})
        .fill(`Tea things that stay warm ${run}`)
      await page.setViewportSize({width: 390, height: 844})
      await page
        .getByRole('button', {name: 'Merge 2 Ideas …', exact: true})
        .click()
      await expect(
        page.getByRole('button', {name: 'Merge for good', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Not yet', exact: true}).click()

      const retyped = await page.request.put(`/api/ideas/${cupId}/type`, {
        data: {ideaType: 'other', version: 1}
      })
      expect(retyped.ok()).toBe(true)
      await page.reload()
      await expect(
        page.getByText(`${cup} can no longer be merged and was left out.`, {
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('merged originals in the list and in their read-only view pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const kettle = `${KETTLE_TITLE} ${run}`
      const teapot = `Self-warming teapot ${run}`
      const merged = `Warm tea set ${run}`
      await logInAndCaptureRichIdea(page, {
        title: kettle,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem: `${KETTLE_PROBLEM_TITLE} ${run}`
      })
      await addNote(page, KETTLE_NOTE)
      await getWayBack(page).click()
      await captureIdea(page, teapot, `A teapot that stays warm ${run}`)
      await mergeIdeas(page, {
        titles: [kettle, teapot],
        merged,
        coreStatement: `Tea things that stay warm ${run}`
      })
      await getWayBack(page).click()
      await getIdeaGroup(page, 'Merged').click()
      await expect(
        page
          .getByRole('list', {name: 'Merged', exact: true})
          .getByRole('link', {name: kettle, exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.getByRole('link', {name: kettle, exact: true}).click()
      await expect(
        page.getByRole('heading', {level: 1, name: kettle, exact: true})
      ).toBeVisible()
      for (const row of [
        'Problems',
        'Questions',
        'Assumptions',
        'First Step',
        'Notes',
        'Links'
      ]) {
        await openRow(page, row)
      }
      await expect(
        page.getByRole('button', {name: 'Link a Problem', exact: true})
      ).toHaveCount(0)
      await expectNoAxeViolations(page)

      await page
        .getByRole('main')
        .getByRole('paragraph')
        .getByRole('link', {name: merged, exact: true})
        .click()
      await deleteShownIdea(page)
      await page.getByRole('link', {name: kettle, exact: true}).click()
      await expect(
        page.getByText(
          `Merged into “${merged}”, which has since been deleted. It stays as a record and can’t be changed.`,
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the top of an Idea passes the accessibility scan with its menus, its message and on the phone', async ({
      page
    }) => {
      const run = randomSuffix()
      await logInAndCaptureExploredIdea(page, buildKettle(run))
      await expect(
        page.getByRole('button', {name: 'Choose the Scale', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await chooseScale(page, 'Small')
      await expect(
        page.getByRole('status').getByText('Scale is now Small', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.route('**/api/ideas/*/stage', (route) =>
        route.fulfill({status: 500})
      )
      await page
        .getByRole('button', {name: 'Move to Shaped', exact: true})
        .click()
      const tryAgain = getStage(page).getByRole('button', {
        name: 'Try again',
        exact: true
      })
      await expect(tryAgain).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas/*/stage')

      await tryAgain.click()
      await expect(
        page
          .getByRole('status')
          .getByRole('button', {name: 'Undo', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page
        .getByRole('button', {name: 'Move back or shelve', exact: true})
        .click()
      await expect(
        page.getByRole('menuitem', {
          name: 'Shelve Park it. You can revive it any time.',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')

      await page.setViewportSize({width: 390, height: 760})
      await expect(
        page.getByText('Current stage: Shaped', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the warning about a Refuted Assumption, in full and as one line, and the menu of an Idea pass the accessibility scan', async ({
      page
    }) => {
      await openNewIdea(page, randomSuffix())
      await addAssumption(page, KETTLE_ASSUMPTION)
      await markAssumption(
        page,
        KETTLE_ASSUMPTION,
        'Refuted',
        KETTLE_REFUTING_NOTE
      )
      await expect(
        page.getByRole('heading', {
          name: 'An Assumption is Refuted',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await askQuestion(page, KETTLE_QUESTION, {blocking: true})
      await expect(
        page.getByText('An Assumption is Refuted.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page
        .getByRole('button', {name: 'More for this Idea', exact: true})
        .click()
      await expect(
        page.getByRole('menuitem', {name: 'Delete …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea with a row that an Agent changed passes the accessibility scan', async ({
      page
    }) => {
      await openNewIdea(page, randomSuffix())
      const ideaUrl = page.url()
      await addQuestionOverMcp(page, KETTLE_QUESTION)
      await page.goto(ideaUrl)
      await expect(
        page.getByRole('button', {name: 'Questions new', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea that is loading, gone or not loaded passes the accessibility scan', async ({
      page
    }) => {
      await openNewIdea(page, randomSuffix())
      const answerAllowed = Promise.withResolvers<undefined>()
      await page.route('**/api/ideas/*', async (route) => {
        await answerAllowed.promise
        await route.abort()
      })
      await page.reload()
      await expect(
        page.getByRole('status').getByText('Loading', {exact: true})
      ).toBeAttached()
      await expectNoAxeViolations(page)

      answerAllowed.resolve(undefined)
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'This Idea could not be loaded',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas/*')

      await page.goto('/ideas/no-such-idea')
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'This Idea is gone',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the delete dialog over an Idea passes the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
      await page.getByRole('link', {name: title, exact: true}).click()
      await page
        .getByRole('button', {name: 'More for this Idea', exact: true})
        .click()
      await expect(
        page.getByRole('menuitem', {name: 'Delete …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('menuitem', {name: 'Delete …', exact: true}).click()
      await expect(
        page.getByRole('dialog', {name: `Delete “${title}”?`, exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea with a Custom Building Set, its menu and the dialog that removes it pass the accessibility scan', async ({
      page
    }) => {
      await openNewIdea(page, randomSuffix())
      await attachBuildingSet(page)
      await page
        .getByRole('button', {name: 'More for this Idea', exact: true})
        .click()
      const remove = page.getByRole('menuitem', {
        name: 'Remove the Custom Building Set …',
        exact: true
      })
      await expect(remove).toBeVisible()
      await expectNoAxeViolations(page)
      await remove.click()
      await expect(
        page.getByRole('dialog', {
          name: 'Remove the Custom Building Set?',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an Idea with its Hand-off Brief passes the accessibility scan before and after Graduation', async ({
      page
    }) => {
      const run = randomSuffix()
      await logInAndCaptureReadyIdea(page, {
        title: `${KETTLE_TITLE} ${run}`,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem: `${KETTLE_PROBLEM_TITLE} ${run}`
      })
      await expect(
        page.getByRole('region', {name: 'Hand-off Brief', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Graduate …', exact: true}).click()
      await expect(
        page.getByText('Give the link to where the work continues.', {
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await serveLooseEnds(page)
      await page.reload()
      await expect(
        page.getByRole('heading', {name: 'Worth a second look', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await startGraduating(page, KETTLE_REPOSITORY_LINK)
      await expect(
        page.getByText('This Merge Proposal turns stale', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas/*/proposals')
      await page.unroute('**/api/ideas/*')
      await page.route('**/api/ideas/*/graduate', (route) => route.abort())
      await graduateForGood(page)
      await expect(page.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas/*/graduate')
      await page.route('**/api/ideas/*/graduate', (route) =>
        route.fulfill({
          status: 409,
          contentType: 'application/problem+json',
          json: {type: 'about:blank', title: 'Version conflict', status: 409}
        })
      )
      await startGraduating(page, KETTLE_REPOSITORY_LINK)
      await graduateForGood(page)
      await expect(
        page.getByRole('button', {name: 'Load the new version', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas/*/graduate')
      let letGraduate = (): void => undefined
      await page.route('**/api/ideas/*/graduate', async (route) => {
        await new Promise<void>((resolve) => {
          letGraduate = resolve
        })
        await route.continue()
      })
      await serveLooseEnds(page, {merges: 2})
      const confirmation = await startGraduating(page, KETTLE_REPOSITORY_LINK)
      await expect(
        confirmation.getByText('These 2 Merge Proposals turn stale', {
          exact: true
        })
      ).toBeVisible()
      await expect(async () => {
        await confirmation
          .getByRole('button', {name: 'Graduate for good', exact: true})
          .click({timeout: 200})
        await expect(
          confirmation.getByRole('button', {name: 'Graduating …', exact: true})
        ).toBeVisible({timeout: 200})
      }).toPass()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas/*')
      await page.unroute('**/api/ideas/*/proposals')
      letGraduate()
      await expect(
        page.getByText('Current stage: Graduated today', {exact: true})
      ).toBeVisible()
      await expect(
        page.getByRole('region', {name: 'Hand-off Brief', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the card passes the accessibility scan before and after an Idea Graduated in it, also when copying is blocked', async ({
      page
    }) => {
      const run = randomSuffix()
      const title = `${KETTLE_TITLE} ${run}`
      await logInAndCaptureReadyIdea(page, {
        title,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem: `${KETTLE_PROBLEM_TITLE} ${run}`
      })
      await askQuestion(page, KETTLE_QUESTION)
      await serveOnlyIdeasTitled(page, [title])
      await page.goto('/ideas')
      const card = getNeedsYouCard(page, title)
      await expect(
        card.getByRole('heading', {name: 'Worth a second look', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.route('**/api/ideas/*/graduate', (route) => route.abort())
      await startGraduating(page, KETTLE_REPOSITORY_LINK)
      await graduateForGood(page)
      await expect(card.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas/*/graduate')
      await startGraduating(page, KETTLE_REPOSITORY_LINK)
      await graduateForGood(page)
      await expect(
        card.getByRole('heading', {name: 'Graduated', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await blockCopying(page)
      await card
        .getByRole('button', {name: 'Copy as Markdown', exact: true})
        .click()
      await expect(
        card.getByRole('group', {
          name: 'Hand-off Brief as Markdown',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test("a Graduated Idea with an Agent's replaced Hand-off Brief passes the accessibility scan", async ({
      page
    }) => {
      await logInAndCaptureIdeaWithAgentBrief(page, KETTLE_HAND_OFF_BRIEF)
      await attachHandOffBrief(page, REWRITTEN_KETTLE_HAND_OFF_BRIEF)
      const history = await openHistory(page)
      await history
        .getByText('Replaced the Hand-off Brief', {exact: true})
        .click()
      await expect(
        history.getByText(`Before: ${KETTLE_HAND_OFF_BRIEF}`, {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')
      await expect(history).toBeHidden()
      await renameShownIdea(page, `${KETTLE_TITLE} ${randomSuffix()}`)
      await page.getByRole('button', {name: 'Generated', exact: true}).click()
      await expect(
        page.getByRole('button', {name: 'Open the History', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a long Hand-off Brief, shortened, open, as Markdown and with copying blocked, passes the accessibility scan', async ({
      page
    }) => {
      await logInAndCaptureIdeaWithAgentBrief(page, LONG_KETTLE_HAND_OFF_BRIEF)
      const showAll = page.getByRole('button', {
        name: 'Show all, about 350 words',
        exact: true
      })
      await expect(showAll).toBeVisible()
      await expectNoAxeViolations(page)
      await showAll.click()
      await expect(
        page.getByRole('button', {name: 'Show less', exact: true})
      ).toBeFocused()
      await expectNoAxeViolations(page)
      await page
        .getByRole('button', {name: 'Show the Markdown', exact: true})
        .click()
      await expect(
        page.getByRole('group', {
          name: 'Hand-off Brief as Markdown',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await blockCopying(page)
      await page
        .getByRole('button', {name: 'Copy as Markdown', exact: true})
        .click()
      await expect(
        page.getByText(
          'Copying is blocked. The Markdown is selected, so you can copy it yourself.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the menu beside "Capture", the form for a new Problem and similar Problems over it pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const linked = `Leaking ${run}umbrella`
      const unused = `Loud ${run}kitchen`
      await logInAndCaptureExploredIdea(page, {
        title: `${KETTLE_TITLE} ${run}`,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem: linked
      })
      await getCaptureArrow(page).click()
      await expect(page.getByRole('menu')).toBeVisible()
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')
      await addProblem(page, unused)
      await expectNoAxeViolations(page)

      const form = await openAddProblem(page)
      await expectNoAxeViolations(page)
      const add = form.getByRole('button', {name: 'Add Problem', exact: true})
      await add.click()
      await expect(form.getByRole('alert')).toHaveCount(2)
      await expectNoAxeViolations(page)
      const title = form.getByLabel('Title', {exact: true})
      await title.fill(linked)
      await form.getByLabel('Statement', {exact: true}).fill(`${run}drips`)
      await expect(
        form.getByRole('button', {name: 'Look at it', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await title.fill(`${run}umbrella ${run}kitchen`)
      await page.setViewportSize({width: 390, height: 360})
      await expect(
        form.getByRole('button', {name: '2 similar', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.setViewportSize({width: 1280, height: 720})
      for (const similar of [linked, unused]) {
        await getSimilarProblem(form, similar).click()
        const opened = page.getByRole('dialog', {name: similar, exact: true})
        await expect(opened).toBeVisible()
        await expectNoAxeViolations(page)
        await page.keyboard.press('Escape')
        await expect(opened).toBeHidden()
      }
      await expectNoAxeViolations(page)
    })

    test('the form for a new Problem passes the accessibility scan while it saves, when it failed, on the phone and after an ended session', async ({
      page,
      context
    }) => {
      const run = randomSuffix()
      await logInAndOpenIdeas(page)
      const form = await openAddProblem(page)
      const title = form.getByLabel('Title', {exact: true})
      const add = form.getByRole('button', {name: 'Add Problem', exact: true})
      await title.fill(`Leaking umbrella ${run}`)
      await form.getByLabel('Statement', {exact: true}).fill(`${run}drips`)
      const saveHeld = Promise.withResolvers<undefined>()
      await page.route('**/api/problems', async (route) => {
        if (route.request().method() === 'POST') {
          await saveHeld.promise
          await route.fetch()
        }
        await route.abort()
      })
      await add.click()
      await expect(
        form.getByRole('button', {name: 'Adding …', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      saveHeld.resolve(undefined)
      await expect(form.getByRole('alert')).toBeVisible()
      await page.setViewportSize({width: 390, height: 780})
      await expectNoAxeViolations(page)
      await page.unroute('**/api/problems')
      await title.fill(`Second umbrella ${run}`)
      await form.getByRole('button', {name: 'Try again', exact: true}).click()
      await expect(form.getByRole('alert')).toContainText(
        'was added the first time, without what you changed since.'
      )
      await expectNoAxeViolations(page)

      // Every answer to a logged-in request sets the session cookie again.
      await page.waitForLoadState('networkidle')
      await context.clearCookies()
      await add.click()
      await logInThroughFake(page)
      await expect(form.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)

      const answerHeld = Promise.withResolvers<undefined>()
      await page.route('**/api/problems', async (route) => {
        if (route.request().method() === 'POST') await answerHeld.promise
        await route.continue()
      })
      await form
        .getByRole('button', {name: 'Log in and add', exact: true})
        .click()
      await form.getByRole('button', {name: 'Close', exact: true}).click()
      await expect(
        getMessage(page, `Still adding “Second umbrella ${run}” …`)
      ).toBeVisible()
      await expectNoAxeViolations(page)
      answerHeld.resolve(undefined)
      await expect(
        getMessage(page, `“Second umbrella ${run}” is added`)
      ).toBeVisible()
    })

    test('a similar Problem that is loading or gone, and the form while the others load, pass the accessibility scan', async ({
      page
    }) => {
      await logInAndOpenIdeas(page)
      const loadHeld = Promise.withResolvers<undefined>()
      await page.route('**/api/problems', async (route) => {
        await loadHeld.promise
        await route.continue()
      })
      await page.goto('/problems(sheet:add-problem/problems/gone)')
      await expect(
        page.getByRole('dialog', {name: 'Loading the Problem', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')
      const form = page.getByRole('dialog', {
        name: 'Add a Problem',
        exact: true
      })
      await form.getByLabel('Title', {exact: true}).fill('Umbrella')
      await expect(
        form.getByText('Looking for similar Problems …', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      loadHeld.resolve(undefined)
      await page.unrouteAll({behavior: 'wait'})
      await page.goto('/problems(sheet:add-problem/problems/gone)')
      await expect(
        page.getByRole('dialog', {name: 'This Problem is gone', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.route('**/api/problems', (route) => route.abort())
      await page.reload()
      await expect(
        page.getByRole('dialog', {
          name: 'This Problem can’t be loaded right now',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('the Problems list with a Problem beside it, its groups and a search without a result, with similar Problems and without, pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const linked = `${KETTLE_PROBLEM_TITLE} ${run}`
      const unlinked = `Loud kitchen ${run}`
      await logInAndCaptureExploredIdea(page, {
        title: `${KETTLE_TITLE} ${run}`,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem: linked
      })
      await page.goto('/problems')
      await addProblem(page, unlinked, 'Nobody hears the kettle')
      await expect(getShownProblem(page, unlinked)).toBeVisible()
      await expectNoAxeViolations(page)

      await page
        .getByRole('button', {name: 'Add a Problem', exact: true})
        .click()
      await expect(
        page.getByRole('dialog', {name: 'Add a Problem', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()

      const search = page.getByLabel('Search Problems', {exact: true})
      await search.fill(`${run} drinks`)
      await page
        .getByRole('button', {name: 'No Ideas yet 0', exact: true})
        .click()
      await expect(
        page.getByRole('button', {
          name: 'Show the match in All Problems',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await search.fill(`${unlinked} again`)
      await expect(
        page.getByText('Similar Problems:', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await search.fill(`${run} nothing like this`)
      await expect(
        page.getByRole('button', {name: 'Clear search', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.route('**/api/problems', async (route) => {
        const response = await route.fetch()
        const problems = (await response.json()) as {title: string}[]
        await route.fulfill({
          response,
          json: problems.filter(({title}) => title === linked)
        })
      })
      await page.reload()
      await page
        .getByRole('button', {name: 'No Ideas yet 0', exact: true})
        .click()
      await expect(
        page.getByText('Every Problem has at least one Idea.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('an opened Problem with its street and merged originals, its menu, its forms, linking an Idea, the dialog that names the linked Ideas, their list, an empty street and the delete dialog pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
      const kettle = `${KETTLE_TITLE} ${run}`
      const teapot = `Self-warming teapot ${run}`
      const merged = `Warm tea set ${run}`
      const empty = `Loud kitchen ${run}`
      await logInAndCaptureExploredIdea(page, {
        title: kettle,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem
      })
      await page.goto('/ideas')
      await captureIdea(page, teapot, `${KETTLE_STATEMENT} again ${run}`)
      await mergeIdeas(page, {
        titles: [kettle, teapot],
        merged,
        coreStatement: `Tea things that stay warm ${run}`
      })
      await page.goto('/problems')
      const rows = page.getByRole('list', {name: 'Problems', exact: true})
      await rows.getByRole('link', {name: problem, exact: true}).click()
      await expect(
        getShownProblem(page, problem).getByRole('list', {
          name: '1 Idea',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page
        .getByRole('button', {name: 'More for this Problem', exact: true})
        .click()
      await expect(page.getByRole('menu')).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('menuitem', {name: 'Rename', exact: true}).click()
      await expect(
        page.getByRole('textbox', {name: 'Title', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()

      await chooseFromProblemMenu(page, 'Rewrite the statement')
      await expect(
        page.getByRole('button', {name: 'Rewrite', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()

      await page
        .getByRole('button', {name: 'Link an existing Idea', exact: true})
        .click()
      await page
        .getByRole('searchbox', {name: 'Which Idea addresses it?', exact: true})
        .fill(run)
      await expect(
        page.getByText('Already linked', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()

      await chooseFromProblemMenu(page, 'Delete …')
      const reviewIdeas = page.getByRole('button', {
        name: 'Review these Ideas',
        exact: true
      })
      await expect(reviewIdeas).toBeVisible()
      await expectNoAxeViolations(page)
      await reviewIdeas.click()
      const backToProblem = page.getByRole('link', {
        name: 'Back to the Problem',
        exact: true
      })
      await expect(backToProblem).toBeVisible()
      await expectNoAxeViolations(page)
      await page.route('**/api/ideas', async (route) => {
        const response = await route.fetch()
        const ideas = (await response.json()) as object[]
        await route.fulfill({
          response,
          json: ideas.map((idea) => ({...idea, problems: []}))
        })
      })
      await page.getByRole('link', {name: merged, exact: true}).click()
      await page.goBack()
      await expect(
        page.getByText(`No Idea is linked to “${problem}” any more.`, {
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas')
      await backToProblem.first().click()

      await getShownProblem(page, problem)
        .getByRole('link', {name: merged, exact: true})
        .click()
      await expect(
        page.getByRole('link', {
          name: `Back to the Problem: ${problem}`,
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await openRow(page, 'Problems')
      await unlinkProblem(page, problem)
      await expect(getMessage(page, 'Problem unlinked')).toBeVisible()
      await page.goBack()
      await page.reload()
      await expect(
        getShownProblem(page, problem).getByText(
          'Only merged Ideas are linked.',
          {exact: true}
        )
      ).toBeVisible()
      await expect(
        rows.getByRole('link', {name: problem, exact: true})
      ).toHaveAccessibleDescription('Only merged Ideas')
      await expectNoAxeViolations(page)

      await addProblem(page, empty)
      await rows.getByRole('link', {name: empty, exact: true}).click()
      await chooseFromProblemMenu(page, 'Rename')
      await page
        .getByRole('textbox', {name: 'Title', exact: true})
        .fill(problem)
      await page.getByRole('button', {name: 'Rename', exact: true}).click()
      await expect(
        page.getByRole('link', {name: 'Open it', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()
      await expect(
        getShownProblem(page, empty).getByText(
          'No Ideas yet. The first one starts this street.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await chooseFromProblemMenu(page, 'Delete …')
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a Problem that changed elsewhere, a change that was not saved, an Idea linked meanwhile, a Problem that was not deleted, Ideas that could not be loaded and Problems that could not be loaded again pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
      await logInAndOpenIdeas(page)
      await captureIdea(page, `${KETTLE_TITLE} ${run}`, KETTLE_STATEMENT)
      await page.goto('/problems')
      await addProblem(page, problem)
      await page
        .getByRole('list', {name: 'Problems', exact: true})
        .getByRole('link', {name: problem, exact: true})
        .click()
      const shown = getShownProblem(page, problem)
      const saveButton = page.getByRole('button', {
        name: 'Rewrite',
        exact: true
      })

      await chooseFromProblemMenu(page, 'Rewrite the statement')
      await page
        .getByLabel('Statement', {exact: true})
        .fill('Nobody drinks cold tea')
      await saveButton.click()
      await expect(getMessage(page, 'Statement rewritten')).toBeVisible()
      await page.route('**/api/problems/*', (route) => route.abort())
      await page.getByRole('button', {name: 'Undo', exact: true}).click()
      await expect(
        shown.getByRole('button', {name: 'Try again', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/problems/*')

      await page.route('**/api/problems/*', (route) =>
        route.fulfill({
          status: 409,
          contentType: 'application/problem+json',
          json: {type: 'about:blank', title: 'Version conflict', status: 409}
        })
      )
      await chooseFromProblemMenu(page, 'Rewrite the statement')
      await page
        .getByLabel('Statement', {exact: true})
        .fill('Tea is lukewarm at best')
      await saveButton.click()
      await expect(
        shown.getByRole('button', {name: 'Load the new version', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.unroute('**/api/problems/*')
      await page.route('**/api/problems/*', (route) => route.abort())
      await saveButton.click()
      await expect(
        shown.getByText(
          'The change was not saved. What you wrote is still here.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await shown.getByRole('button', {name: 'Cancel', exact: true}).click()

      await page.unroute('**/api/problems/*')
      await page.route('**/api/problems/*', (route) =>
        route.fulfill({
          status: 409,
          contentType: 'application/problem+json',
          json: {type: 'about:blank', title: 'Still linked', status: 409}
        })
      )
      await page.route('**/api/ideas', (route) => route.abort())
      await chooseFromProblemMenu(page, 'Delete …')
      await page
        .getByRole('dialog')
        .getByRole('button', {name: 'Delete for good', exact: true})
        .click()
      await expect(
        page.getByText('The linked Ideas could not be loaded.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      const problemId = new URL(page.url()).pathname.split('/').at(-1)
      await page.unroute('**/api/ideas')
      await page.route('**/api/ideas', async (route) => {
        const response = await route.fetch()
        const [idea] = (await response.json()) as object[]
        await route.fulfill({
          response,
          json: Array.from({length: 6}, (_, index) => ({
            ...idea,
            id: `linked-${String(index)}`,
            problems: [{id: problemId, title: problem, statement: problem}]
          }))
        })
      })
      await page
        .getByRole('dialog')
        .getByRole('button', {name: 'Try again', exact: true})
        .click()
      await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(
        6
      )
      await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(
        'An Idea was linked just now. Nothing was deleted.'
      )
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Close', exact: true}).click()

      await page.unroute('**/api/ideas')
      await page.unroute('**/api/problems/*')
      await page.reload()
      await page.route('**/api/problems/*', (route) => route.abort())
      await chooseFromProblemMenu(page, 'Delete …')
      await page
        .getByRole('button', {name: 'Delete for good', exact: true})
        .click()
      await expect(
        page.getByText(
          'The Problem was not deleted, because Alexandria can’t be reached.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', {name: 'Cancel', exact: true}).click()

      await page.route('**/api/ideas', (route) => route.abort())
      await shown
        .getByRole('button', {name: 'Link an existing Idea', exact: true})
        .click()
      await expect(
        shown.getByText(
          'The Ideas could not be loaded, so none can be linked now.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page.unroute('**/api/ideas')

      await page.unroute('**/api/problems/*')
      await page.route('**/api/problems', (route) => route.abort())
      await chooseFromProblemMenu(page, 'Rewrite the statement')
      await page
        .getByLabel('Statement', {exact: true})
        .fill('Tea is lukewarm at best')
      await saveButton.click()
      await expect(
        page.getByText('The Problems could not be loaded again.', {
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('a Problem on a page of its own on the phone, also when the Problems could not be loaded again, and the list there, pass the accessibility scan', async ({
      page
    }) => {
      const run = randomSuffix()
      const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
      await page.setViewportSize({width: 360, height: 640})
      await logInAndCaptureExploredIdea(page, {
        title: `${KETTLE_TITLE} ${run}`,
        idea: `${KETTLE_STATEMENT} ${run}`,
        problem
      })
      await page.goto('/problems')
      const row = page
        .getByRole('list', {name: 'Problems', exact: true})
        .getByRole('link', {name: problem, exact: true})
      await expect(row).toBeVisible()
      await expectNoAxeViolations(page)

      await row.click()
      await expect(
        page.getByRole('heading', {level: 1, name: problem, exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.route('**/api/problems', (route) => route.abort())
      await chooseFromProblemMenu(page, 'Rewrite the statement')
      await page
        .getByLabel('Statement', {exact: true})
        .fill('Tea is lukewarm at best')
      await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
      await expect(
        page.getByText('The Problems could not be loaded again.', {exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('Problems while they load, when they can’t be loaded, before the first one and a Problem that is gone pass the accessibility scan', async ({
      page
    }) => {
      await logInAndOpenIdeas(page)
      let answerLoad = (): void => undefined
      const loadHeld = new Promise<void>((resolve) => {
        answerLoad = resolve
      })
      await page.route('**/api/problems', async (route) => {
        await loadHeld
        await route.fulfill({json: []})
      })
      await page.goto('/problems')
      await expect(page.getByText('Loading', {exact: true})).toBeVisible()
      await expectNoAxeViolations(page)

      answerLoad()
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'Add your first Problem',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      await page
        .getByRole('button', {name: 'Add a Problem', exact: true})
        .click()
      await expect(
        page.getByRole('dialog', {name: 'Add a Problem', exact: true})
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.keyboard.press('Escape')
      await page.unroute('**/api/problems')
      await page.route('**/api/problems', (route) => route.abort())
      await page.reload()
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'The Problems could not be loaded',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
      const form = await openAddProblem(page)
      await form.getByLabel('Title', {exact: true}).fill('Violin')
      await expect(
        form.getByText(
          'The other Problems can’t be loaded, so similar ones are not shown. You can still add this one.',
          {exact: true}
        )
      ).toBeVisible()
      await expectNoAxeViolations(page)

      await page.unroute('**/api/problems')
      await page.goto('/problems/no-such-problem')
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'This Problem is gone',
          exact: true
        })
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })
  })
}
