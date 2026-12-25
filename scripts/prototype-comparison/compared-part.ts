import type {Locator, Page} from '@playwright/test'
import type {Measure} from './measure.ts'
import type {Variant} from './variant.ts'

/** Where to find an element: a CSS selector, or a function for anything else. */
type Finder = string | ((page: Page) => Locator)

/**
 * Where the vertical position is measured from: the bottom edge of the part (or
 * the top of the window) above, or the top edge of a part beside or around it.
 */
type VerticalPosition =
  | {below: string; alongside?: undefined}
  | {alongside: string; below?: undefined}

export type ComparedPart = VerticalPosition & {
  /** Unique within its screen. */
  name: string
  app: Finder
  prototype: Finder
  /**
   * The part whose right edge the space before is measured from. It replaces
   * the distance from the left.
   */
  after?: string
  /** What depends on the example content, such as the width of a Title. */
  leaveOut?: readonly Measure[]
  /** The one size that shows the part. */
  onlyOn?: Variant['size']
  /** The open issue that builds the part, so it isn't a difference until then. */
  leftToIssue?: number
}
