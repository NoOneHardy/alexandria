import type {Page} from '@playwright/test'

/** Other canvases keep working, such as the one the comparison measures with. */
export async function disableWebGl(page: Page): Promise<void> {
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called on the canvas below
    const {getContext} = HTMLCanvasElement.prototype
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, kind: string, options?: unknown) {
        return kind.startsWith('webgl')
          ? null
          : getContext.call(this, kind, options)
      }
    })
  })
}
