import {type Box3, MOUSE, type PerspectiveCamera, TOUCH, Vector3} from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import type {CameraPlace} from '../models/camera-place'
import type {MapView} from '../models/map-view'
import type {StandingBuilding} from '../models/standing-building'
import type {ViewFrame} from '../models/view-frame'
import {findWayIntoSight} from './find-way-into-sight'
import {frameVillage} from './frame-village'

// Close enough for a few Buildings to fill the view.
const CLOSEST_DISTANCE = 8
const FURTHEST_PER_WHOLE_DISTANCE = 1.15
// A Village of a few Buildings would otherwise fill the screen with them.
const CLOSEST_WHOLE_DISTANCE = 30
// The Buildings face this way, so every screen shows them from the front. On an
// upright one, a wide Village leaves space above and below.
const TOWARDS_CAMERA = new Vector3(0, 1.25, 1).normalize()

// Zooming in goes this much of the way to what it moves towards.
const SHARE_OF_WAY_TOWARDS = 0.6
const GLIDE_MS = 520
// Further than a press that slips a little moves the camera, in shares of its
// distance.
const MOVED_BY_HAND_PER_DISTANCE = 0.01

interface Glide {
  destination: CameraPlace
  /** The view it goes back to, or undefined on the way to a Building. */
  backTo: MapView['before']
  requestedFrame: number
}

// Moves the camera over the Village like over a map: dragging moves it,
// scrolling and pinching zoom, and nothing turns it.
export function createMapControls(
  camera: PerspectiveCamera,
  canvas: HTMLElement,
  onChange: () => void,
  prefersReducedMotion: () => boolean
) {
  const controls = new OrbitControls(camera, canvas)
  controls.enableRotate = false
  controls.screenSpacePanning = false
  controls.zoomToCursor = true
  controls.mouseButtons.LEFT = MOUSE.PAN
  controls.touches = {ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_PAN}
  let village: Box3 | undefined
  // Where the middle of the view may lie: the Village, and past its edge what a
  // covered Building at the edge needs.
  let targetBounds: Box3 | undefined
  let frame: ViewFrame | undefined
  let showsWhole = true
  let viewBefore: MapView['before']
  // Where the last move that was not made by hand has ended.
  let settled = readPlace()
  let movesByItself = false
  let glide: Glide | undefined

  function isWhole(view: MapView): boolean {
    return (
      view.showsWhole &&
      village !== undefined &&
      view.village?.equals(village) === true &&
      hasSameSize(view.viewport, frame?.viewport)
    )
  }

  function readPlace(): CameraPlace {
    return {position: camera.position.clone(), target: controls.target.clone()}
  }

  function measureWholeView(): CameraPlace | undefined {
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

  function limitDistance(): void {
    const whole = measureWholeView()
    if (whole === undefined) return
    const wholeDistance = whole.position.distanceTo(whole.target)
    controls.minDistance = Math.min(CLOSEST_DISTANCE, wholeDistance)
    controls.maxDistance = Math.max(
      wholeDistance * FURTHEST_PER_WHOLE_DISTANCE,
      controls.getDistance()
    )
  }

  function place({position, target}: CameraPlace): void {
    movesByItself = true
    controls.minDistance = 0
    controls.maxDistance = Infinity
    camera.position.copy(position)
    controls.target.copy(target)
    // Tells of the change itself only when the camera has moved.
    if (!controls.update()) onChange()
    movesByItself = false
  }

  function settleAt(destination: CameraPlace): void {
    place(destination)
    limitDistance()
    settled = readPlace()
    targetBounds = village?.clone().expandByPoint(settled.target)
  }

  function stopGliding(): void {
    if (glide === undefined) return
    cancelAnimationFrame(glide.requestedFrame)
    // Stopped on the way back, it still has somewhere to go back to.
    viewBefore ??= glide.backTo
    glide = undefined
    settleAt(readPlace())
  }

  function showWhole(): void {
    stopGliding()
    showsWhole = true
    viewBefore = undefined
    const whole = measureWholeView()
    if (whole !== undefined) settleAt(whole)
  }

  function glideTo(destination: CameraPlace, backTo?: MapView['before']): void {
    stopGliding()
    const start = readPlace()
    const startedAt = performance.now()
    const arrive = (): void => {
      glide = undefined
      settleAt(destination)
      showsWhole = backTo?.showsWhole ?? false
    }
    const moveOn = (): void => {
      const share = Math.min(1, (performance.now() - startedAt) / GLIDE_MS)
      if (share === 1 || prefersReducedMotion()) {
        arrive()
        return
      }
      const eased = 1 - (1 - share) ** 3
      place({
        position: start.position.clone().lerp(destination.position, eased),
        target: start.target.clone().lerp(destination.target, eased)
      })
      glide = {
        destination,
        backTo,
        requestedFrame: requestAnimationFrame(moveOn)
      }
    }
    moveOn()
  }

  // A Village dragged out of sight would leave nothing to find the way back by.
  function keepTargetInBounds(): void {
    if (targetBounds === undefined) return
    const inside = controls.target
      .clone()
      .clamp(targetBounds.min, targetBounds.max)
    inside.y = controls.target.y
    camera.position.add(inside.clone().sub(controls.target))
    controls.target.copy(inside)
  }

  function noticeMoveByHand(): void {
    const moved = Math.max(
      camera.position.distanceTo(settled.position),
      controls.target.distanceTo(settled.target)
    )
    if (moved <= controls.getDistance() * MOVED_BY_HAND_PER_DISTANCE) return
    showsWhole = false
    viewBefore = undefined
  }

  controls.addEventListener('start', stopGliding)
  controls.addEventListener('change', () => {
    if (!movesByItself) {
      noticeMoveByHand()
      keepTargetInBounds()
    }
    onChange()
  })

  return {
    // Shows the whole of it, also once the canvas has a size, unless the person
    // has moved to a part of it.
    setVillage(bounds: Box3): void {
      village = bounds.clone()
      if (showsWhole || glide?.backTo?.showsWhole === true) {
        showWhole()
        return
      }
      targetBounds = village.clone().expandByPoint(controls.target)
      limitDistance()
    },
    showWhole,
    // A new padding alone waits for the next time the whole Village is shown.
    fitTo(canvasFrame: ViewFrame): void {
      const sizeBefore = frame?.viewport
      frame = canvasFrame
      if (showsWhole || glide?.backTo?.showsWhole === true) {
        if (!hasSameSize(sizeBefore, canvasFrame.viewport)) showWhole()
      } else if (glide === undefined) limitDistance()
    },
    zoom(distanceFactor: number, towards?: Vector3): void {
      stopGliding()
      const distance = Math.min(
        Math.max(controls.getDistance() * distanceFactor, controls.minDistance),
        controls.maxDistance
      )
      const {position, target} = readPlace()
      const towardsCamera = position.sub(target).normalize()
      if (towards !== undefined && distanceFactor < 1) {
        target.lerp(towards, SHARE_OF_WAY_TOWARDS)
      }
      showsWhole = false
      viewBefore = undefined
      settleAt({
        position: target.clone().addScaledVector(towardsCamera, distance),
        target
      })
    },
    // Moves the view only as far as the Building needs to stand clear.
    moveIntoSight(building: StandingBuilding, canvasFrame: ViewFrame): void {
      stopGliding()
      const way = findWayIntoSight(building, camera, canvasFrame)
      if (way === undefined) return
      viewBefore ??= {...readPlace(), showsWhole}
      showsWhole = false
      const {position, target} = readPlace()
      glideTo({position: position.add(way), target: target.add(way)})
    },
    // Undoes `moveIntoSight`, unless the person has moved the view since.
    moveBack(canvasFrame: ViewFrame): void {
      if (viewBefore === undefined) return
      stopGliding()
      const before = viewBefore
      viewBefore = undefined
      frame = canvasFrame
      const whole = before.showsWhole ? measureWholeView() : undefined
      glideTo(whole ?? before, before)
    },
    readView(): MapView {
      return {
        ...(glide?.destination ?? readPlace()),
        showsWhole: glide?.backTo?.showsWhole ?? showsWhole,
        viewport: frame?.viewport,
        village: village?.clone(),
        before: viewBefore
      }
    },
    // The whole Village is measured anew when it or the canvas has changed.
    showView(view: MapView): void {
      stopGliding()
      if (view.showsWhole && !isWhole(view)) {
        showWhole()
        return
      }
      settleAt(view)
      showsWhole = view.showsWhole
      viewBefore = view.before
    },
    dispose(): void {
      if (glide !== undefined) cancelAnimationFrame(glide.requestedFrame)
      controls.dispose()
    }
  }
}

function hasSameSize(
  one: ViewFrame['viewport'] | undefined,
  other: ViewFrame['viewport'] | undefined
): boolean {
  return one?.width === other?.width && one?.height === other?.height
}
