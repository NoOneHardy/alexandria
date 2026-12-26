import type {Page} from '@playwright/test'
import type {ComparedContent} from './compared-content.ts'
import type {ComparedPart} from './compared-part.ts'
import type {Variant} from './variant.ts'

type Preparation = (page: Page, size: Variant['size']) => Promise<void>

/** One screen in one state. */
export interface ComparedScreen {
  /** Names the pictures, and the screen in the report and in the record. */
  name: string
  /** The folder in `docs/design/` with the prototype and its record. */
  design: string
  appAddress: (content: ComparedContent) => string
  /** Brings the loaded screen into its state, such as an open form. */
  prepareApp?: Preparation
  prototypeAddress: string
  preparePrototype?: Preparation
  /** Leaves the pointer where the preparation put it, for what it opens. */
  keepsPointer?: boolean
  parts: readonly ComparedPart[]
}
