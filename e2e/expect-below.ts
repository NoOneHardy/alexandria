import {expect, type Locator} from '@playwright/test'

/** Checks that one thing stands below another, so that neither covers the other. */
export async function expectBelow(
  lower: Locator,
  upper: Locator
): Promise<void> {
  await expect
    .poll(async () => {
      const [lowerBox, upperBox] = await Promise.all([
        lower.boundingBox(),
        upper.boundingBox()
      ])
      if (lowerBox === null || upperBox === null) return null
      return lowerBox.y - (upperBox.y + upperBox.height)
    })
    .toBeGreaterThanOrEqual(0)
}
