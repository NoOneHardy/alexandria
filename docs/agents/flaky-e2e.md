# Flaky e2e tests

Read this to write an e2e test that doesn't fail now and then, to reproduce one that does, and to prove its fix.

## What already prevents it

Every spec takes `test` from `e2e/test.ts`, which

- **holds every `click` for 50 ms**, as a person does. If a button moves away when it is pressed, the press is lost on every run instead of now and then. That is a bug in the app: fix it there;
- **drops the route handlers** when a test ends, so that none of them fails it afterwards;
- **offers `endSession`**, which waits for the answers still on their way before it clears the cookies;
- **slows the test's first page down** when `E2E_SHAKEN=1` is set: a slower processor and a network delay that depends on the test's title. CI does this on every branch but `develop`, so a race shows up in the pull request that brings it.

ESLint reports fixed waits, `networkidle` and `expect(await locator.isVisible())`. What is left to the test:

- **Wait for the result of a step before the next one.** A press on a second link calls off the navigation of the first. A helper that opens something waits until it is there (`openScreen`).
- **Save under a Title of the test's own**, with `randomSuffix()`: all tests share one database, where a Title is taken once.
- **Measure positions in `expect.poll` or `toPass`**, and Buildings with `hoverVillageBuilding` and `expectVillageBuildingAt`, which wait until the view stands still.

Each repetition of `pnpm e2e:shaken <file> --repeat-each=5` has another network delay.

A failure is never settled by running the job again. Find its cause from the trace, in the app as well as in the test. The worked example is #447, where a `page.goto` collided with a redirect that was still loading.

## Provoke the failure

Write a probe, a throwaway spec such as `e2e/probe-<issue>.spec.ts`, that slows down the request you suspect until the test fails with the error from CI, word for word. Another error is another bug.

- **Hold a request**: `page.route` holds the first request of a navigation, but never sees the server redirects that follow it. The DevTools protocol pauses every hop:

  ```ts
  const cdp = await page.context().newCDPSession(page)
  cdp.on('Fetch.requestPaused', ({requestId, request}) => {
    const isHeld = new URL(request.url).pathname === '/e2e-agent-callback'
    setTimeout(
      () => {
        cdp.send('Fetch.continueRequest', {requestId}).catch(() => undefined)
      },
      isHeld ? delay : 0
    )
  })
  await cdp.send('Fetch.enable', {patterns: [{urlPattern: '*'}]})
  ```

- **Match on the pathname**: a pattern over the whole URL also matches a request that carries the address in its query, as the authorize URL does with its `redirect_uri`.
- **Sweep short delays**: one test per delay, from 0 to 60 ms in steps of 2, with `--repeat-each=3`. A race has a narrow window: in #447 the delays up to 26 ms failed, while 1500 ms never did.

## Prove the fix

Run the same probe before and after the fix and note both counts, such as 20 of 90 failed and 0 of 90 failed. The run before needs `--max-failures=0`, since `playwright.config.ts` stops a run after a few failures; the run after keeps the limit, so that a wrong fix shows up at once.

Delete the probe before the commit and put both counts in the pull request.
