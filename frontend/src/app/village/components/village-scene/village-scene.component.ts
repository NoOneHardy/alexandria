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
  Box3,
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

// Renders only when the plan, the theme or the camera changes. The camera's
// three.js events never set a signal, so moving it runs no change detection.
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
  private villageMeshes: Mesh[] = []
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
    const groundBounds = new Box3()
      .setFromPoints([
        new Vector3(),
        ...plan.buildings.map(
          ({position}) => new Vector3(position.x, 0, position.z)
        )
      ])
      .expandByScalar(GROUND_MARGIN)
    const centre = groundBounds.getCenter(new Vector3()).setY(0)
    const size = groundBounds.getSize(new Vector3())

    const ground = new Mesh(
      new PlaneGeometry(size.x, size.z).rotateX(-Math.PI / 2),
      this.groundMaterial
    )
    ground.position.copy(centre)
    this.villageMeshes.push(ground)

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
      this.villageMeshes.push(mesh)
    }
    this.scene.add(...this.villageMeshes)

    const reach = Math.max(size.x, size.z)
    this.camera.position.set(centre.x, reach * 0.7, centre.z + reach * 0.9)
    this.controls?.target.copy(centre)
    this.controls?.update()
    this.fitToCanvas()
  }

  private clearVillage(): void {
    this.scene.remove(...this.villageMeshes)
    for (const mesh of this.villageMeshes) {
      mesh.geometry.dispose()
    }
    this.villageMeshes = []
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

  // three.js can't resolve the theme's CSS custom properties, but the computed
  // colour of an element styled with one is plain rgb() it can parse.
  private readColour({nativeElement}: ElementRef<HTMLElement>): Color {
    return new Color(getComputedStyle(nativeElement).color)
  }
}
