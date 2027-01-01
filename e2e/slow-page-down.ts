import type {Page, TestInfo} from '@playwright/test'

const PROCESSOR_SLOWDOWN = 2
const MAX_LATENCY_MS = 300

/**
 * Slows the page down, so that a step that doesn't wait for the one before
 * fails. The delay of the network comes from the test's title: a failure comes
 * back on the next run, and `--repeat-each` tries other delays.
 */
export async function slowPageDown(
  page: Page,
  {title, repeatEachIndex}: TestInfo
): Promise<void> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', {rate: PROCESSOR_SLOWDOWN})
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: chooseLatency(`${title} ${String(repeatEachIndex)}`),
    downloadThroughput: -1,
    uploadThroughput: -1
  })
}

function chooseLatency(seed: string): number {
  let hash = 0
  for (const character of seed) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) % 1_000_003
  }
  return hash % MAX_LATENCY_MS
}
