# Flaky e2e tests

Read this to reproduce an e2e test that fails only now and then, and to prove its fix. The worked example is #447, where a `page.goto` collided with a redirect that was still loading.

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
