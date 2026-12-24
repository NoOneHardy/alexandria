import {
  Component,
  DestroyRef,
  type ElementRef,
  afterNextRender,
  afterRenderEffect,
  effect,
  inject,
  input,
  signal,
  viewChild,
  viewChildren
} from '@angular/core'
import {Router, RouterLink} from '@angular/router'
import type {Building} from '@alexandria/common/building-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer
} from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {ThemeService} from '../../../shared/services/theme.service'
import {createBuildings} from '../../scene/create-buildings'
import {createCars} from '../../scene/create-cars'
import {createGround} from '../../scene/create-ground'
import {createRoadDecorations} from '../../scene/create-road-decorations'
import {locateBuildingOnScreen} from '../../scene/locate-building-on-screen'
import {pickBuilding} from '../../scene/pick-building'
import {VillageService} from '../../services/village.service'

// A press that moves further than this is a drag of the camera, not a click.
const CLICK_TOLERANCE_PX = 4
// Playwright reads where each Building is on screen through this hook,
// because the canvas has no element to click per Building.
const LOCATE_BUILDING_HOOK = 'locateVillageBuilding'
// The browser draws no frames while the page is hidden, so the first one after
// that would let the cars jump ahead by the whole time in between.
const LONGEST_FRAME_SECONDS = 0.1

// Renders only when the plan, the theme or the camera changes, and continuously
// while cars are driving, outside change detection. The camera's
// three.js events never set a signal, so moving it runs no change detection;
// the pointer sets one only when it moves onto another Building.
@Component({
  selector: 'alx-village-scene',
  imports: [RouterLink],
  templateUrl: './village-scene.component.html',
  styleUrl: './village-scene.component.scss'
})
export class VillageSceneComponent {
  readonly plan = input.required<VillagePlan>()
  private readonly theme = inject(ThemeService)
  private readonly router = inject(Router)
  private readonly villageService = inject(VillageService)
  protected readonly hoveredBuilding = signal<Building | undefined>(undefined)
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')
  private readonly colourProbe =
    viewChild.required<ElementRef<HTMLElement>>('colourProbe')
  private readonly hoverTextBox =
    viewChild.required<ElementRef<HTMLElement>>('hoverTextBox')
  private readonly neighbourhoodNames =
    viewChildren<ElementRef<HTMLElement>>('neighbourhoodName')
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(45, 1, 0.1, 500)
  private readonly sun = new DirectionalLight(undefined, 2.6)
  private readonly sky = new HemisphereLight(undefined, undefined, 1.5)
  private renderer: WebGLRenderer | undefined
  private controls: OrbitControls | undefined
  private readonly raycaster = new Raycaster()
  private pointerAt: Vector2 | undefined
  // Where the one pointer that may still click went down. A second pointer, as
  // in a pinch, turns the press into a camera gesture.
  private pressedAt: Vector2 | undefined
  private pressedPointers = 0
  private readonly ground = createGround((token) => this.readColour(token))
  private readonly roadDecorations = createRoadDecorations((token) =>
    this.readColour(token)
  )
  private readonly cars = createCars((token) => this.readColour(token))
  private readonly buildings = createBuildings({
    readColour: (token) => this.readColour(token),
    readModelFile: (modelHash) => this.villageService.readModelFile(modelHash),
    onLateArrival: () => {
      this.render()
      this.hoverBuildingUnderPointer()
    }
  })
  private readonly reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  )

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement
      const renderer = new WebGLRenderer({canvas, antialias: true, alpha: true})
      renderer.setPixelRatio(window.devicePixelRatio)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = PCFShadowMap
      this.renderer = renderer
      this.controls = new OrbitControls(this.camera, canvas)
      this.controls.addEventListener('change', () => {
        this.render()
        this.hoverBuildingUnderPointer()
      })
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
        this.buildings.group
      )
      const resizeObserver = new ResizeObserver(() => {
        this.fitToCanvas()
      })
      resizeObserver.observe(canvas)
      const stopPicking = this.listenForPicks(canvas)
      const driveOrParkCars = (): void => {
        this.driveOrParkCars()
      }
      this.reducedMotion.addEventListener('change', driveOrParkCars)
      Reflect.set(window, LOCATE_BUILDING_HOOK, (ideaId: string) =>
        this.locateBuilding(ideaId)
      )
      destroyRef.onDestroy(() => {
        Reflect.deleteProperty(window, LOCATE_BUILDING_HOOK)
        stopPicking()
        this.reducedMotion.removeEventListener('change', driveOrParkCars)
        renderer.setAnimationLoop(null)
        resizeObserver.disconnect()
        this.controls?.dispose()
        this.ground.dispose()
        this.roadDecorations.dispose()
        this.cars.dispose()
        this.buildings.dispose()
        this.sun.dispose()
        renderer.dispose()
      })
      this.paintInThemeColours()
      this.buildVillage(this.plan())
    })
    effect(() => {
      const plan = this.plan()
      if (this.renderer !== undefined) this.buildVillage(plan)
    })
    // The names change in the template after the plan, so they are placed once
    // the template has rendered them.
    afterRenderEffect(() => {
      this.neighbourhoodNames()
      this.placeNeighbourhoodNames()
    })
    effect(() => {
      this.theme.mode()
      if (this.renderer === undefined) return
      this.paintInThemeColours()
      this.render()
    })
  }

  private buildVillage(plan: VillagePlan): void {
    this.hideHoverText()
    const groundBounds = this.ground.lay(plan)
    const centre = groundBounds.getCenter(new Vector3()).setY(0)
    const size = groundBounds.getSize(new Vector3())

    this.roadDecorations.place(plan)
    this.cars.place(plan)
    this.buildings.place(plan.buildings)

    const reach = Math.max(
      size.x,
      size.z,
      this.buildings.measureTallestHeight() * 1.4
    )
    this.camera.position.set(centre.x, reach * 0.7, centre.z + reach * 0.9)
    this.controls?.target.copy(centre)
    this.controls?.update()
    this.aimSun(centre, reach)
    this.fitToCanvas()
    this.driveOrParkCars()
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
      // The camera stands still, so the Neighbourhood names need no new places.
      this.renderer?.render(this.scene, this.camera)
    })
  }

  private aimSun(centre: Vector3, reach: number): void {
    this.sun.position
      .copy(centre)
      .add(new Vector3(-0.6, 1, 0.45).multiplyScalar(reach))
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
    this.ground.paint()
    this.roadDecorations.paint()
    this.cars.paint()
    this.buildings.paint()
    this.sun.color = this.readColour('--alx-village-sunlight')
    this.sky.color = this.readColour('--alx-village-skylight')
    this.sky.groundColor = this.readColour('--alx-village-groundlight')
  }

  private listenForPicks(canvas: HTMLCanvasElement): () => void {
    const abort = new AbortController()
    const options = {signal: abort.signal}
    const forgetPointer = (): void => {
      this.pointerAt = undefined
      this.pressedAt = undefined
      this.pressedPointers = 0
      this.hideHoverText()
    }
    canvas.addEventListener(
      'pointerdown',
      (event) => {
        this.pressedPointers++
        const clicking = this.pressedPointers === 1 && event.button === 0
        this.pressedAt = clicking ? readOffset(event) : undefined
        this.hideHoverText()
      },
      options
    )
    canvas.addEventListener(
      'pointermove',
      (event) => {
        this.pointerAt = readOffset(event)
        if (this.pressedPointers === 0) this.hoverBuildingUnderPointer()
      },
      options
    )
    canvas.addEventListener(
      'pointerup',
      (event) => {
        const pressedAt = this.pressedAt
        this.pressedAt = undefined
        this.pressedPointers = Math.max(0, this.pressedPointers - 1)
        this.pointerAt = readOffset(event)
        const clicked =
          pressedAt !== undefined &&
          pressedAt.distanceTo(this.pointerAt) <= CLICK_TOLERANCE_PX
        const building = this.hoverBuildingUnderPointer()
        if (clicked && building !== undefined) {
          void this.router.navigate(['/ideas', building.ideaId])
        }
      },
      options
    )
    canvas.addEventListener('pointercancel', forgetPointer, options)
    canvas.addEventListener('pointerleave', forgetPointer, options)
    return () => {
      abort.abort()
    }
  }

  private hoverBuildingUnderPointer(): Building | undefined {
    if (this.pointerAt === undefined || this.pressedPointers > 0) {
      this.hideHoverText()
      return undefined
    }
    const building = this.pickBuildingAt(this.pointerAt)
    if (building === undefined) this.hideHoverText()
    else this.showHoverText(building, this.pointerAt)
    return building
  }

  private pickBuildingAt({x, y}: Vector2): Building | undefined {
    const canvas = this.canvas().nativeElement
    this.raycaster.setFromCamera(
      new Vector2(
        (x / canvas.clientWidth) * 2 - 1,
        1 - (y / canvas.clientHeight) * 2
      ),
      this.camera
    )
    return pickBuilding(this.raycaster, this.buildings.getPlacedBuildings())
  }

  private showHoverText(building: Building, {x, y}: Vector2): void {
    const canvas = this.canvas().nativeElement
    canvas.style.cursor = 'pointer'
    this.hoveredBuilding.set(building)
    const across = x > canvas.clientWidth / 2 ? 'calc(-100% - 12px)' : '12px'
    const down = y > canvas.clientHeight / 2 ? 'calc(-100% - 12px)' : '12px'
    this.hoverTextBox().nativeElement.style.transform = `translate(${String(x)}px, ${String(y)}px) translate(${across}, ${down})`
  }

  private hideHoverText(): void {
    this.canvas().nativeElement.style.cursor = ''
    this.hoveredBuilding.set(undefined)
  }

  private locateBuilding(ideaId: string): {x: number; y: number} | null {
    const building = this.plan().buildings.find(
      (candidate) => candidate.ideaId === ideaId
    )
    // A model that is still loading may come to stand in front of the point.
    if (building === undefined || this.buildings.awaitsSetModels()) return null
    const onScreen = locateBuildingOnScreen(
      building,
      this.camera,
      this.buildings.getPlacedBuildings()
    )
    if (onScreen === undefined) return null
    const bounds = this.canvas().nativeElement.getBoundingClientRect()
    return {
      x: bounds.left + ((onScreen.x + 1) / 2) * bounds.width,
      y: bounds.top + ((1 - onScreen.y) / 2) * bounds.height
    }
  }

  private fitToCanvas(): void {
    const canvas = this.canvas().nativeElement
    if (canvas.clientWidth === 0 || canvas.clientHeight === 0) return
    this.renderer?.setSize(canvas.clientWidth, canvas.clientHeight, false)
    this.camera.aspect = canvas.clientWidth / canvas.clientHeight
    this.camera.updateProjectionMatrix()
    this.render()
  }

  private render(): void {
    this.renderer?.render(this.scene, this.camera)
    this.placeNeighbourhoodNames()
  }

  private placeNeighbourhoodNames(): void {
    const canvas = this.canvas().nativeElement
    const {neighbourhoods} = this.plan()
    this.neighbourhoodNames().forEach(({nativeElement}, index) => {
      const position = neighbourhoods[index]?.position
      if (position === undefined) return
      const onScreen = new Vector3(position.x, 0, position.z).project(
        this.camera
      )
      nativeElement.hidden = onScreen.z > 1
      const left = ((onScreen.x + 1) / 2) * canvas.clientWidth
      const top = ((1 - onScreen.y) / 2) * canvas.clientHeight
      nativeElement.style.transform = `translate(${String(left)}px, ${String(top)}px) translate(-50%, -50%)`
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

function readOffset({offsetX, offsetY}: PointerEvent): Vector2 {
  return new Vector2(offsetX, offsetY)
}
