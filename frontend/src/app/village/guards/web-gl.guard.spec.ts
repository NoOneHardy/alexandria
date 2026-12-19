import {TestBed} from '@angular/core/testing'
import {Router, provideRouter} from '@angular/router'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {VillageFallbackService} from '../../shared/services/village-fallback.service'
import {webGlGuard} from './web-gl.guard'

describe('webGlGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {path: 'village', children: [], canActivate: [webGlGuard]},
          {path: 'ideas', children: []}
        ])
      ]
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function openVillageWith(context: object | null): Promise<string> {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as WebGL2RenderingContext | null
    )
    const router = TestBed.inject(Router)
    await router.navigateByUrl('/village')
    return router.url
  }

  it('opens the Village where WebGL is available', async () => {
    expect(await openVillageWith({getExtension: () => null})).toBe('/village')
    expect(TestBed.inject(VillageFallbackService).villageUnavailable()).toBe(
      false
    )
  })

  it('sends a person without WebGL to the list, which can say why', async () => {
    expect(await openVillageWith(null)).toBe('/ideas')
    expect(TestBed.inject(VillageFallbackService).villageUnavailable()).toBe(
      true
    )
  })
})
