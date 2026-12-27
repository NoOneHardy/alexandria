import {
  Component,
  DOCUMENT,
  DestroyRef,
  type ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren
} from '@angular/core'
import type {Building} from '@alexandria/common/building-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  type Vector2,
  Vector3,
  WebGLRenderer
} from 'three'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {IdeaNeed} from '../../../shared/models/idea-need'
import {IdeaNeedTextPipe} from '../../../shared/pipes/idea-need-text.pipe'
import {StageOrTypePipe} from '../../../shared/pipes/stage-or-type.pipe'
import {ThemeService} from '../../../shared/services/theme.service'
import {createBuildings} from '../../scene/create-buildings'
import {createCars} from '../../scene/create-cars'
import {createGround} from '../../scene/create-ground'
import {createMapControls} from '../../scene/create-map-controls'
import {createRoadDecorations} from '../../scene/create-road-decorations'
import {convertToCanvas} from '../../scene/convert-to-canvas'
import {createSelectionRing} from '../../scene/create-selection-ring'
import {listBuildingHeights} from '../../scene/list-building-heights'
import {listenForPresses} from '../../scene/listen-for-presses'
import {locateBuildingOnScreen} from '../../scene/locate-building-on-screen'
import {measureBuildingBoxes} from '../../scene/measure-building-boxes'
import {pickPin} from '../../scene/pick-pin'
import {pickOnCanvas} from '../../scene/pick-on-canvas'
import {PRESS_TOLERANCE_PX} from '../../scene/press-tolerance'
import {placePins} from '../../scene/place-pins'
import {readViewFrame} from '../../scene/read-view-frame'
import {VILLAGE_LIGHT} from '../../scene/village-light'
import type {Pin} from '../../models/pin'
import type {PressReach} from '../../models/press-reach'
import type {StandingBuilding} from '../../models/standing-building'
import type {ViewFrame} from '../../models/view-frame'
import {VillageVisitService} from '../../services/village-visit.service'
import {VillageService} from '../../services/village.service'
import {VillageSignsComponent} from '../village-signs/village-signs.component'

// Playwright reads where each Building is on screen through this hook,
// because the canvas has no element to click per Building.
const LOCATE_BUILDING_HOOK = 'locateVillageBuilding'
// The browser draws no frames while the page is hidden, so the first one after
// that would let the cars jump ahead by the whole time in between.
const LONGEST_FRAME_SECONDS = 0.1
// What one press of a zoom button does to the camera's distance.
const CLOSER_DISTANCE_FACTOR = 0.7
const FURTHER_DISTANCE_FACTOR = 1.43
// From the ground towards the sun.
const SUN_DIRECTION = new Vector3(-0.6, 0.85, 0.45)
// How much of the ground around the outermost Buildings and roads may lie
// outside the view of the whole Village.
const UNFRAMED_GROUND_MARGIN = 2.5
// Renders only when the plan, the theme or the camera changes, and continuously
// while cars are driving, outside change detection. The camera's
// three.js events never set a signal, so moving it runs no change detection;
// the pointer sets one only when it moves onto another Building.
@Component({
  selector: 'alx-village-scene',
  imports: [
    IconComponent,
    IdeaNeedTextPipe,
    StageOrTypePipe,
    VillageSignsComponent
  ],
  templateUrl: './village-scene.component.html',
  styleUrl: './village-scene.component.scss'
})
export class VillageSceneComponent {
  /** The Village of today, which the view is framed for on every day. */
  readonly plan = input.required<VillagePlan>()
  /** What of it stands on the chosen day. */
  readonly shownPlan = input.required<VillagePlan>()
  /** The Ideas as they were on that day, by their ids. */
  readonly ideas = input.required<ReadonlyMap<string, Idea>>()
  /** Why Ideas need the person, by their ids. Their Buildings carry a pin. */
  readonly needs = input.required<ReadonlyMap<string, IdeaNeed>>()
  readonly selectedIdeaId = input.required<string | null>()
  /** The card of the selected Idea, which the Building stays clear of. */
  readonly card = input.required<HTMLElement | undefined>()
  /** A note that lies over the Village, which the signs stay clear of. */
  readonly note = input.required<HTMLElement | undefined>()
  /** The timeline, which the Village and its signs stay clear of. */
  readonly timeline = input.required<HTMLElement | undefined>()
  readonly buildingPressed = output<Building>()
  readonly groundPressed = output()
  private readonly theme = inject(ThemeService)
  private readonly villageService = inject(VillageService)
  private readonly visit = inject(VillageVisitService)
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  private readonly hoveredBuilding = signal<Building | undefined>(undefined)
  protected readonly hoveredIdea = computed(() => {
    const building = this.hoveredBuilding()
    return building && this.ideas().get(building.ideaId)
  })
  protected readonly pinnedBuildings = computed(() =>
    this.shownPlan().buildings.filter(({ideaId}) => this.needs().has(ideaId))
  )
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')
  private readonly colourProbe =
    viewChild.required<ElementRef<HTMLElement>>('colourProbe')
  private readonly tools = viewChild.required<ElementRef<HTMLElement>>('tools')
  private readonly firstTool =
    viewChild.required<ElementRef<HTMLElement>>('firstTool')
  private readonly hoverTextBox =
    viewChild.required<ElementRef<HTMLElement>>('hoverTextBox')
  private readonly signs = viewChild.required(VillageSignsComponent)
  private readonly pinElements = viewChildren<ElementRef<SVGElement>>('pin')
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(32, 1, 0.1, 900)
  private readonly sun = new DirectionalLight()
  private readonly sky = new HemisphereLight()
  private renderer: WebGLRenderer | undefined
  private controls: ReturnType<typeof createMapControls> | undefined
  private requestedRender: number | undefined
  private pointerAt: Vector2 | undefined
  private heights: ReadonlyMap<Building, number> = new Map()
  private boxes: ReadonlyMap<Building, Box3> = new Map()
  private pins: Pin[] = []
  private framedPlan: VillagePlan | undefined
  private longestShadow = 0
  private villageBounds = new Box3()
  // The one the scene shows as selected, once its card stands beside it.
  private shownIdeaId: string | null = null
  private readonly ground = createGround((token) => this.readColour(token))
  private readonly roadDecorations = createRoadDecorations((token) =>
    this.readColour(token)
  )
  private readonly cars = createCars((token) => this.readColour(token))
  private readonly buildings = createBuildings({
    readColour: (token) => this.readColour(token),
    readModelFile: (modelHash) => this.villageService.readModelFile(modelHash),
    onLateArrival: () => {
      this.measureBuildings()
      this.requestRender()
    }
  })
  private readonly selectionRing = createSelectionRing((token) =>
    this.readColour(token)
  )
  private readonly reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  )

  constructor() {
    const destroyRef = inject(DestroyRef)
    const {fonts} = inject(DOCUMENT)
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement
      const renderer = new WebGLRenderer({canvas, antialias: true, alpha: true})
      renderer.setPixelRatio(window.devicePixelRatio)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = PCFShadowMap
      this.renderer = renderer
      const controls = createMapControls(
        this.camera,
        canvas,
        () => {
          this.requestRender()
        },
        () => this.reducedMotion.matches
      )
      this.controls = controls
      this.sun.castShadow = true
      this.sun.shadow.mapSize.set(2048, 2048)
      this.sun.shadow.bias = -0.0004
      this.sun.shadow.normalBias = 0.02
      this.scene.add(
        this.sky,
        this.sun,
        this.sun.target,
        this.ground.group,
        this.roadDecorations.group,
        this.cars.group,
        this.buildings.group,
        this.selectionRing.mesh
      )
      const resizeObserver = new ResizeObserver(() => {
        this.fitToCanvas()
      })
      resizeObserver.observe(canvas)
      const stopListening = listenForPresses(canvas, {
        onHover: (point) => {
          this.pointerAt = point
          this.hoverBuildingUnderPointer()
        },
        onPress: (point, reach) => {
          const building = this.pickBuildingAt(point, reach)
          const releasedSign = this.signs().release()
          if (building !== undefined) this.buildingPressed.emit(building)
          else if (!releasedSign) this.groundPressed.emit()
        }
      })
      const driveOrParkCars = (): void => {
        this.driveOrParkCars()
      }
      this.reducedMotion.addEventListener('change', driveOrParkCars)
      Reflect.set(window, LOCATE_BUILDING_HOOK, (ideaId: string) =>
        this.locateBuilding(ideaId)
      )
      destroyRef.onDestroy(() => {
        Reflect.deleteProperty(window, LOCATE_BUILDING_HOOK)
        stopListening()
        this.reducedMotion.removeEventListener('change', driveOrParkCars)
        renderer.setAnimationLoop(null)
        if (this.requestedRender !== undefined) {
          cancelAnimationFrame(this.requestedRender)
        }
        resizeObserver.disconnect()
        this.visit.view = controls.readView()
        controls.dispose()
        this.ground.dispose()
        this.roadDecorations.dispose()
        this.cars.dispose()
        this.buildings.dispose()
        this.selectionRing.dispose()
        this.sun.dispose()
        renderer.dispose()
      })
      this.paintInThemeColours()
      this.buildVillage(this.plan(), this.shownPlan())
      this.showLastView()
      void fonts.ready.then(() => {
        if (!destroyRef.destroyed) this.signs().measureAgain()
      })
    })
    effect(() => {
      const plan = this.plan()
      const shownPlan = this.shownPlan()
      if (this.renderer === undefined) return
      untracked(() => {
        this.buildVillage(plan, shownPlan)
      })
    })
    // The signs, the pins, the card and the note change in the template after
    // the plan, so the first two are placed once it has rendered them all.
    afterRenderEffect(() => {
      this.shownPlan()
      this.pinElements()
      this.card()
      this.note()
      this.timeline()
      untracked(() => {
        this.placePins()
        this.placeSigns()
      })
    })
    afterRenderEffect(() => {
      this.showSelection(this.selectedIdeaId(), this.card())
    })
    effect(() => {
      this.theme.mode()
      if (this.renderer === undefined) return
      this.paintInThemeColours()
      this.requestRender()
    })
  }

  private buildVillage(plan: VillagePlan, shownPlan: VillagePlan): void {
    this.hideHoverText()
    const isNewVillage = plan !== this.framedPlan
    if (isNewVillage) this.prepareForVillage(plan)
    this.ground.lay(plan, this.longestShadow, shownPlan)
    // The whole Village was placed to be measured.
    if (!isNewVillage || shownPlan !== plan) {
      this.buildings.place(shownPlan.buildings)
    }
    this.roadDecorations.place(shownPlan)
    this.cars.place(shownPlan)
    this.measureBuildings()
    this.placeSelectionRing()
    if (isNewVillage) {
      this.fitToCanvas()
      this.controls?.setVillage(this.villageBounds)
    } else this.requestRender()
    this.driveOrParkCars()
  }

  // Places the whole Village to fit the light and the bounds of the view to it,
  // so that neither changes while the days go by.
  private prepareForVillage(plan: VillagePlan): void {
    this.framedPlan = plan
    this.buildings.place(plan.buildings)
    const tallestHeight = this.buildings.measureTallestHeight()
    this.longestShadow =
      (tallestHeight * Math.hypot(SUN_DIRECTION.x, SUN_DIRECTION.z)) /
      SUN_DIRECTION.y
    const groundBounds = this.ground.lay(plan, this.longestShadow)
    const centre = groundBounds.getCenter(new Vector3()).setY(0)
    const size = groundBounds.getSize(new Vector3())
    this.aimSun(centre, Math.max(size.x, size.z, tallestHeight * 1.4))
    this.villageBounds = groundBounds.expandByScalar(-UNFRAMED_GROUND_MARGIN)
    this.villageBounds.max.setY(tallestHeight)
  }

  getFirstControl(): HTMLElement {
    return this.firstTool().nativeElement
  }

  private showLastView(): void {
    const {view} = this.visit
    if (view === undefined) return
    this.controls?.showView(view)
    this.shownIdeaId = this.selectedIdeaId()
    // Its Building may be gone since.
    if (this.shownIdeaId === null) this.controls?.moveBack(this.readFrame())
  }

  // The card comes and goes in the template after the selection has changed.
  private showSelection(
    ideaId: string | null,
    card: HTMLElement | undefined
  ): void {
    const cardIsSettled = (ideaId === null) === (card === undefined)
    if (this.controls === undefined || !cardIsSettled) return
    if (ideaId === this.shownIdeaId) return
    this.shownIdeaId = ideaId
    this.placeSelectionRing()
    this.requestRender()
    const building = this.findSelectedBuilding()
    if (building === undefined) this.controls.moveBack(this.readFrame())
    else {
      this.controls.moveIntoSight(
        this.measureStanding(building),
        this.readFrame()
      )
    }
  }

  private findSelectedBuilding(): Building | undefined {
    const ideaId = this.selectedIdeaId()
    return this.shownPlan().buildings.find(
      (building) => building.ideaId === ideaId
    )
  }

  private placeSelectionRing(): void {
    this.selectionRing.lieAround(this.findSelectedBuilding()?.position)
  }

  private measureBuildings(): void {
    this.boxes = measureBuildingBoxes(this.buildings.getPlacedBuildings())
    this.heights = listBuildingHeights(this.boxes)
  }

  private measureStanding(building: Building): StandingBuilding {
    const {x, z} = building.position
    return {
      foot: new Vector3(x, 0, z),
      top: new Vector3(x, this.heights.get(building) ?? 0, z)
    }
  }

  protected zoomIn(): void {
    const building = this.findSelectedBuilding()
    this.controls?.zoom(
      CLOSER_DISTANCE_FACTOR,
      building && this.measureStanding(building).foot
    )
  }

  protected zoomOut(): void {
    this.controls?.zoom(FURTHER_DISTANCE_FACTOR)
  }

  protected showWhole(): void {
    this.controls?.fitTo(this.readFrame())
    this.controls?.showWhole()
  }

  private driveOrParkCars(): void {
    if (!this.cars.areOnRoad() || this.reducedMotion.matches) {
      this.renderer?.setAnimationLoop(null)
      return
    }
    let previousTime: number | undefined
    this.renderer?.setAnimationLoop((time) => {
      const seconds = (time - (previousTime ?? time)) / 1000
      previousTime = time
      this.cars.drive(Math.min(seconds, LONGEST_FRAME_SECONDS))
      // The camera stands still, so the signs and pins need no new places.
      this.renderer?.render(this.scene, this.camera)
    })
  }

  private aimSun(centre: Vector3, reach: number): void {
    this.sun.position.copy(centre).addScaledVector(SUN_DIRECTION, reach)
    this.sun.target.position.copy(centre)
    const shadowCamera = this.sun.shadow.camera
    shadowCamera.left = -reach
    shadowCamera.right = reach
    shadowCamera.top = reach
    shadowCamera.bottom = -reach
    shadowCamera.near = 0.1
    shadowCamera.far = reach * 4
    shadowCamera.updateProjectionMatrix()
  }

  private paintInThemeColours(): void {
    const light = VILLAGE_LIGHT[this.theme.mode()]
    this.ground.paint(light.shadowOpacity)
    this.roadDecorations.paint()
    this.cars.paint()
    this.buildings.paint()
    this.selectionRing.paint()
    this.sun.intensity = light.sunIntensity
    this.sky.intensity = light.skyIntensity
    this.sun.color = this.readColour('--alx-village-sunlight')
    this.sky.color = this.readColour('--alx-village-skylight')
    this.sky.groundColor = this.readColour('--alx-village-groundlight')
  }

  private hoverBuildingUnderPointer(): void {
    const building =
      this.pointerAt &&
      this.pickBuildingAt(this.pointerAt, PRESS_TOLERANCE_PX.mouse)
    if (this.pointerAt === undefined || building === undefined) {
      this.hideHoverText()
    } else this.showHoverText(building, this.pointerAt)
  }

  private pickBuildingAt(
    point: Vector2,
    reach: PressReach
  ): Building | undefined {
    return pickOnCanvas(
      point,
      {
        pins: this.pins,
        placed: this.buildings.getPlacedBuildings(),
        heights: this.heights,
        camera: this.camera,
        viewport: this.readViewport()
      },
      reach
    )
  }

  private readViewport(): ViewFrame['viewport'] {
    const {clientWidth, clientHeight} = this.canvas().nativeElement
    return {width: clientWidth, height: clientHeight}
  }

  private showHoverText(building: Building, {x, y}: Vector2): void {
    const canvas = this.canvas().nativeElement
    canvas.style.cursor = 'pointer'
    this.hoveredBuilding.set(building)
    const across = x > canvas.clientWidth / 2 ? 'calc(-100% - 12px)' : '14px'
    const down = y > canvas.clientHeight / 2 ? 'calc(-100% - 12px)' : '14px'
    this.hoverTextBox().nativeElement.style.transform = `translate(${String(x)}px, ${String(y)}px) translate(${across}, ${down})`
  }

  private hideHoverText(): void {
    this.canvas().nativeElement.style.cursor = ''
    this.hoveredBuilding.set(undefined)
  }

  private locateBuilding(ideaId: string): {x: number; y: number} | null {
    const building = this.shownPlan().buildings.find(
      (candidate) => candidate.ideaId === ideaId
    )
    // A model that is still loading may come to stand in front of the point.
    if (building === undefined || this.buildings.awaitsSetModels()) return null
    // The camera may have moved since the last frame.
    if (this.requestedRender !== undefined) this.render()
    const viewport = this.readViewport()
    const onScreen = locateBuildingOnScreen(
      building,
      this.camera,
      this.buildings.getPlacedBuildings(),
      (point) => {
        const pinned = pickPin(
          convertToCanvas(point, viewport),
          this.pins,
          PRESS_TOLERANCE_PX.touch.besidePin
        )
        return pinned !== undefined && pinned !== building
      }
    )
    if (onScreen === undefined) return null
    const bounds = this.canvas().nativeElement.getBoundingClientRect()
    const {x, y} = convertToCanvas(onScreen, viewport)
    return {x: bounds.left + x, y: bounds.top + y}
  }

  private fitToCanvas(): void {
    const canvas = this.canvas().nativeElement
    if (canvas.clientWidth === 0 || canvas.clientHeight === 0) return
    this.renderer?.setSize(canvas.clientWidth, canvas.clientHeight, false)
    this.camera.aspect = canvas.clientWidth / canvas.clientHeight
    this.camera.updateProjectionMatrix()
    this.controls?.fitTo(this.readFrame())
    this.render()
  }

  private readFrame(): ViewFrame {
    return readViewFrame(
      this.canvas().nativeElement,
      this.tools().nativeElement,
      this.card(),
      this.timeline()
    )
  }

  // A drag or a pinch changes the camera several times between two frames,
  // and each drawing of a large Village takes long.
  private requestRender(): void {
    this.requestedRender ??= requestAnimationFrame(() => {
      this.render()
      this.hoverBuildingUnderPointer()
    })
  }

  private render(): void {
    if (this.requestedRender !== undefined) {
      cancelAnimationFrame(this.requestedRender)
      this.requestedRender = undefined
    }
    this.renderer?.render(this.scene, this.camera)
    this.placePins()
    this.placeSigns()
  }

  private placePins(): void {
    const pinned = this.pinnedBuildings()
    this.pins = placePins(
      pinned,
      this.heights,
      this.camera,
      this.readViewport()
    )
    this.pinElements().forEach(({nativeElement: {style}}, index) => {
      const place = this.pins.findIndex(
        ({building}) => building === pinned[index]
      )
      const pin = this.pins[place]
      style.visibility = pin === undefined ? 'hidden' : 'visible'
      if (pin === undefined) return
      style.width = `${String(pin.width)}px`
      style.height = `${String(pin.height)}px`
      style.zIndex = String(place)
      style.transform = `translate(${String(pin.left)}px, ${String(pin.top)}px)`
    })
  }

  private placeSigns(): void {
    const canvasBounds = this.canvas().nativeElement.getBoundingClientRect()
    const covers = [
      this.tools().nativeElement,
      this.card(),
      this.note(),
      this.timeline()
    ]
      .filter((cover) => cover !== undefined)
      .map((cover) => {
        const {left, top, width, height} = cover.getBoundingClientRect()
        return {
          left: left - canvasBounds.left,
          top: top - canvasBounds.top,
          width,
          height
        }
      })
    this.signs().place({
      boxes: this.boxes,
      pins: this.pins,
      covers,
      camera: this.camera,
      viewport: this.readViewport()
    })
  }

  // three.js can't resolve the theme's CSS custom properties, but the computed
  // colour of an element styled with one is plain rgb() it can parse.
  private readColour(token: string): Color {
    const probe = this.colourProbe().nativeElement
    probe.style.color = `var(${token})`
    return new Color(getComputedStyle(probe).color)
  }
}
