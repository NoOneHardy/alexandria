import {type Box3, MOUSE, type PerspectiveCamera, TOUCH, Vector3} from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import type {ViewFrame} from '../models/view-frame'
import {frameVillage} from './frame-village'

// Close enough for a few Buildings to fill the view.
const CLOSEST_DISTANCE = 8
const FURTHEST_PER_WHOLE_DISTANCE = 1.15
// A Village of a few Buildings would otherwise fill the screen with them.
const CLOSEST_WHOLE_DISTANCE = 30
// The Buildings face this way, so every screen shows them from the front. On an
// upright one, a wide Village leaves space above and below.
const TOWARDS_CAMERA = new Vector3(0, 1.25, 1).normalize()

// Moves the camera over the Village like over a map: dragging moves it,
// scrolling and pinching zoom, and nothing turns it.
export function createMapControls(
  camera: PerspectiveCamera,
  canvas: HTMLElement,
  onChange: () => void
) {
  const controls = new OrbitControls(camera, canvas)
  controls.enableRotate = false
  controls.screenSpacePanning = false
  controls.zoomToCursor = true
  controls.mouseButtons.LEFT = MOUSE.PAN
  controls.touches = {ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_PAN}
  let village: Box3 | undefined
  let frame: ViewFrame | undefined
  let showsWhole = false

  function measureWholeView() {
    if (village === undefined || frame === undefined) return undefined
    const {min, max} = village
    const corners = [min.x, max.x].flatMap((x) =>
      [min.z, max.z].flatMap((z) => [
        new Vector3(x, 0, z),
        new Vector3(x, max.y, z)
      ])
    )
    const {position, target} = frameVillage(
      corners,
      TOWARDS_CAMERA,
      camera,
      frame
    )
    const distance = Math.max(
      position.distanceTo(target),
      CLOSEST_WHOLE_DISTANCE
    )
    position.copy(target).addScaledVector(TOWARDS_CAMERA, distance)
    return {position, target}
  }

  function limitDistance(wholeDistance: number): void {
    controls.minDistance = Math.min(CLOSEST_DISTANCE, wholeDistance)
    controls.maxDistance = Math.max(
      wholeDistance * FURTHEST_PER_WHOLE_DISTANCE,
      controls.getDistance()
    )
  }

  function showWhole(): void {
    showsWhole = true
    const whole = measureWholeView()
    if (whole === undefined) return
    controls.minDistance = 0
    controls.maxDistance = Infinity
    camera.position.copy(whole.position)
    controls.target.copy(whole.target)
    // Tells of the change itself only when the camera has moved.
    if (!controls.update()) onChange()
    limitDistance(whole.position.distanceTo(whole.target))
  }

  // A Village dragged out of sight would leave nothing to find the way back by.
  function keepTargetInVillage(): void {
    if (village === undefined || showsWhole) return
    const inside = controls.target.clone().clamp(village.min, village.max)
    inside.y = controls.target.y
    camera.position.add(inside.clone().sub(controls.target))
    controls.target.copy(inside)
  }

  controls.addEventListener('start', () => {
    showsWhole = false
  })
  controls.addEventListener('change', () => {
    keepTargetInVillage()
    onChange()
  })

  return {
    // Shows the whole of it, also once the canvas has a size.
    setVillage(bounds: Box3): void {
      village = bounds.clone()
      showWhole()
    },
    showWhole,
    fitTo(canvasFrame: ViewFrame): void {
      frame = canvasFrame
      if (showsWhole) {
        showWhole()
        return
      }
      const whole = measureWholeView()
      if (whole !== undefined) {
        limitDistance(whole.position.distanceTo(whole.target))
      }
    },
    zoom(distanceFactor: number): void {
      showsWhole = false
      const distance = Math.min(
        Math.max(controls.getDistance() * distanceFactor, controls.minDistance),
        controls.maxDistance
      )
      const towardsCamera = camera.position
        .clone()
        .sub(controls.target)
        .normalize()
      camera.position
        .copy(controls.target)
        .addScaledVector(towardsCamera, distance)
      controls.update()
    },
    dispose(): void {
      controls.dispose()
    }
  }
}
