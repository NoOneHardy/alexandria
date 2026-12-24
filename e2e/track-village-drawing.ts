import type {Page} from '@playwright/test'

interface VillageDrawing {
  draws: number
  instancedDraws: number
}

interface DrawTrackingWindow {
  villageDrawing?: VillageDrawing
}

export async function trackVillageDrawing(
  page: Page
): Promise<() => Promise<VillageDrawing>> {
  await page.addInitScript(() => {
    const drawing = {draws: 0, instancedDraws: 0}
    ;(window as DrawTrackingWindow).villageDrawing = drawing
    const context = WebGL2RenderingContext.prototype
    /* eslint-disable @typescript-eslint/unbound-method -- each wrapper calls the original with its own `this` */
    const {
      drawArrays,
      drawElements,
      drawArraysInstanced,
      drawElementsInstanced
    } = context
    /* eslint-enable @typescript-eslint/unbound-method */
    context.drawArrays = function (...args) {
      drawing.draws++
      drawArrays.apply(this, args)
    }
    context.drawElements = function (...args) {
      drawing.draws++
      drawElements.apply(this, args)
    }
    context.drawArraysInstanced = function (...args) {
      drawing.draws++
      drawing.instancedDraws++
      drawArraysInstanced.apply(this, args)
    }
    context.drawElementsInstanced = function (...args) {
      drawing.draws++
      drawing.instancedDraws++
      drawElementsInstanced.apply(this, args)
    }
  })
  return () =>
    page.evaluate(
      () =>
        (window as DrawTrackingWindow).villageDrawing ?? {
          draws: 0,
          instancedDraws: 0
        }
    )
}
