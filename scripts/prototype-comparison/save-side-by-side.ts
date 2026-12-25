import type {Page} from '@playwright/test'

const encode = (picture: Buffer): string =>
  `data:image/png;base64,${picture.toString('base64')}`

export async function saveSideBySide(
  page: Page,
  {
    prototype,
    app,
    width,
    path
  }: {prototype: Buffer; app: Buffer; width: number; path: string}
): Promise<void> {
  await page.setViewportSize({width: 2 * width + 60, height: 400})
  await page.setContent(`
    <style>
      body { display: flex; gap: 20px; align-items: start; margin: 0; padding: 20px; background: #888 }
      figure { margin: 0 }
      figcaption { padding: 6px 0; font: 600 16px sans-serif }
      img { display: block; width: ${String(width)}px }
    </style>
    <figure><figcaption>Prototype</figcaption><img src="${encode(prototype)}"></figure>
    <figure><figcaption>App</figcaption><img src="${encode(app)}"></figure>
  `)
  await page.screenshot({path, fullPage: true})
}
