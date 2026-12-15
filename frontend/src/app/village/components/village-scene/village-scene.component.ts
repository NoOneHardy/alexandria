import {
  Component,
  DestroyRef,
  type ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  viewChild
} from '@angular/core'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {
  AmbientLight,
  BoxGeometry,
  type BufferGeometry,
  Color,
  DirectionalLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer
} from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {ThemeService} from '../../../shared/services/theme.service'

const GROUND_MARGIN = 4

const FORM_GEOMETRIES: Record<BuildingForm, () => BufferGeometry> = {
  brick: () => new BoxGeometry(1.2, 0.5, 0.6).translate(0, 0.25, 0)
}

// Renders only when the plan, the theme or the camera changes, from three.js
// events, so nothing here touches signals or runs Angular change detection.
@Component({
  selector: 'alx-village-scene',
  templateUrl: './village-scene.component.html',
  styleUrl: './village-scene.component.scss'
})
export class VillageSceneComponent {
  readonly plan = input.required<VillagePlan>()
  private readonly theme = inject(ThemeService)
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')
  private readonly brickColour =
    viewChild.required<ElementRef<HTMLElement>>('brickColour')
  private readonly groundColour =
    viewChild.required<ElementRef<HTMLElement>>('groundColour')
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(45, 1, 0.1, 500)
  private renderer: WebGLRenderer | undefined
  private controls: OrbitControls | undefined
  private village: Mesh[] = []
  private readonly groundMaterial = new MeshLambertMaterial()
  private readonly brickMaterial = new MeshLambertMaterial()

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement
      const renderer = new WebGLRenderer({canvas, antialias: true, alpha: true})
      renderer.setPixelRatio(window.devicePixelRatio)
      this.renderer = renderer
      this.controls = new OrbitControls(this.camera, canvas)
      this.controls.addEventListener('change', () => {
        this.render()
      })
      this.scene.add(new AmbientLight(0xffffff, 1.6))
      const sun = new DirectionalLight(0xffffff, 1.8)
      sun.position.set(-8, 14, 6)
      this.scene.add(sun)
      const resizeObserver = new ResizeObserver(() => {
        this.fitToCanvas()
      })
      resizeObserver.observe(canvas)
      destroyRef.onDestroy(() => {
        resizeObserver.disconnect()
        this.controls?.dispose()
        this.clearVillage()
        this.groundMaterial.dispose()
        this.brickMaterial.dispose()
        renderer.dispose()
      })
      this.paintInThemeColours()
      this.buildVillage(this.plan())
    })
    effect(() => {
      const plan = this.plan()
      if (this.renderer !== undefined) this.buildVillage(plan)
    })
    effect(() => {
      this.theme.mode()
      if (this.renderer === undefined) return
      this.paintInThemeColours()
      this.render()
    })
  }

  private buildVillage(plan: VillagePlan): void {
    this.clearVillage()
    const xs = plan.buildings.map(({position}) => position.x)
    const zs = plan.buildings.map(({position}) => position.z)
    const minX = Math.min(0, ...xs) - GROUND_MARGIN
    const maxX = Math.max(0, ...xs) + GROUND_MARGIN
    const minZ = Math.min(0, ...zs) - GROUND_MARGIN
    const maxZ = Math.max(0, ...zs) + GROUND_MARGIN
    const centre = new Vector3((minX + maxX) / 2, 0, (minZ + maxZ) / 2)

    const ground = new Mesh(
      new PlaneGeometry(maxX - minX, maxZ - minZ).rotateX(-Math.PI / 2),
      this.groundMaterial
    )
    ground.position.copy(centre)
    this.village.push(ground)

    for (const [form, createGeometry] of Object.entries(FORM_GEOMETRIES)) {
      const buildings = plan.buildings.filter(
        (building) => building.form === form
      )
      if (buildings.length === 0) continue
      const mesh = new InstancedMesh(
        createGeometry(),
        this.brickMaterial,
        buildings.length
      )
      buildings.forEach(({position}, index) => {
        mesh.setMatrixAt(
          index,
          new Matrix4().makeTranslation(position.x, 0, position.z)
        )
      })
      this.village.push(mesh)
    }
    this.scene.add(...this.village)

    const reach = Math.max(maxX - minX, maxZ - minZ)
    this.camera.position.set(centre.x, reach * 0.7, centre.z + reach * 0.9)
    this.controls?.target.copy(centre)
    this.controls?.update()
    this.fitToCanvas()
  }

  private clearVillage(): void {
    this.scene.remove(...this.village)
    for (const mesh of this.village) {
      mesh.geometry.dispose()
    }
    this.village = []
  }

  private paintInThemeColours(): void {
    this.groundMaterial.color = this.readColour(this.groundColour())
    this.brickMaterial.color = this.readColour(this.brickColour())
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
  }

  // The theme's colours reach three.js through elements styled with them.
  private readColour({nativeElement}: ElementRef<HTMLElement>): Color {
    return new Color(getComputedStyle(nativeElement).color)
  }
}
