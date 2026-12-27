import type {Box3} from 'three'
import type {CameraPlace} from './camera-place'
import type {ViewFrame} from './view-frame'

/** What the map shows, to be shown again on the next visit. */
export interface MapView extends CameraPlace {
  /** Whether it follows the whole Village when that or the canvas changes. */
  showsWhole: boolean
  viewport: ViewFrame['viewport'] | undefined
  village: Box3 | undefined
  /** The view from before a covered Building was moved into sight. */
  before: (CameraPlace & {showsWhole: boolean}) | undefined
}
