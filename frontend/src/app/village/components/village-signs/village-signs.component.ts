import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  viewChildren
} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {MathUtils} from 'three'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {SignPlace} from '../../models/sign-place'
import {listSigns} from '../../scene/list-signs'
import {listenForSignPresses} from '../../scene/listen-for-sign-presses'
import {placeSigns} from '../../scene/place-signs'

type Surroundings = Parameters<typeof placeSigns>[1]
type NameSize = Parameters<typeof placeSigns>[0][number]['nameSize']

const SOLID_SIGN_EDGE_MARGIN_PX = 4

// Which sign is solid and where each stands follow the camera, so both are set
// on the elements, outside change detection. "Ideas" and the pages of the
// Problems lead a screen reader or a keyboard to the same places.
@Component({
  selector: 'alx-village-signs',
  imports: [IconComponent, RouterLink],
  templateUrl: './village-signs.component.html',
  styleUrl: './village-signs.component.scss',
  host: {'aria-hidden': 'true'}
})
export class VillageSignsComponent {
  readonly plan = input.required<VillagePlan>()
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly signElements = viewChildren<ElementRef<HTMLElement>>('sign')
  protected readonly signs = computed(() => listSigns(this.plan()))
  private presses: ReturnType<typeof listenForSignPresses> | undefined
  private surroundings: Surroundings | undefined
  // Measuring a sign makes the browser lay it out, too slow for every frame.
  private readonly nameSizes = new Map<string, NameSize>()
  private measuredCanvasWidth: number | undefined

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const presses = listenForSignPresses(this.host.nativeElement, () => {
        this.placeAgain()
      })
      this.presses = presses
      destroyRef.onDestroy(presses.stopListening)
    })
  }

  /** Stands the signs where they cover nothing, as the camera sees it now. */
  place(surroundings: Surroundings): void {
    this.surroundings = surroundings
    const {viewport} = surroundings
    if (viewport.width !== this.measuredCanvasWidth) {
      this.measuredCanvasWidth = viewport.width
      this.nameSizes.clear()
    }
    const elements = this.signElements().map(({nativeElement}) => nativeElement)
    const signs = this.signs().flatMap((sign, index) => {
      const element = elements[index]
      if (element === undefined) return []
      return {sign, element, nameSize: this.measureName(sign.title, element)}
    })
    placeSigns(signs, surroundings).forEach((place, index) => {
      const element = signs[index]?.element
      if (element !== undefined) this.show(element, place, viewport)
    })
  }

  /** Turns a solid sign see-through again, and says whether one was seen. */
  release(): boolean {
    const solidSign = this.presses?.getSolidSign()
    this.presses?.release()
    return solidSign !== undefined && solidSign.style.visibility !== 'hidden'
  }

  /** For a change that makes the names wider or narrower, such as their font. */
  measureAgain(): void {
    this.nameSizes.clear()
    this.placeAgain()
  }

  private placeAgain(): void {
    if (this.surroundings !== undefined) this.place(this.surroundings)
  }

  private measureName(title: string, element: HTMLElement): NameSize {
    const known = this.nameSizes.get(title)
    if (known !== undefined) return known
    element.classList.remove('small', 'solid')
    element.style.width = ''
    element.style.height = ''
    const size = {width: element.offsetWidth, height: element.offsetHeight}
    this.nameSizes.set(title, size)
    return size
  }

  private show(
    element: HTMLElement,
    place: SignPlace | undefined,
    viewport: Surroundings['viewport']
  ): void {
    const {classList, style} = element
    const isSolid = element === this.presses?.getSolidSign()
    style.visibility = place === undefined ? 'hidden' : 'visible'
    classList.toggle('solid', isSolid)
    if (place === undefined) return
    const isSmall = place.isSmall && !isSolid
    classList.toggle('small', isSmall)
    style.width = isSmall ? `${String(place.width)}px` : ''
    style.height = isSmall ? `${String(place.height)}px` : ''
    let x = place.left + place.width / 2
    let y = place.top + place.height / 2
    if (isSolid) {
      x = keepWithin(x, element.offsetWidth, viewport.width)
      y = keepWithin(y, element.offsetHeight, viewport.height)
    }
    style.transform = `translate(${String(x)}px, ${String(y)}px) translate(-50%, -50%)`
  }
}

function keepWithin(middle: number, size: number, canvasSize: number): number {
  const nearest = size / 2 + SOLID_SIGN_EDGE_MARGIN_PX
  return MathUtils.clamp(middle, nearest, canvasSize - nearest)
}
