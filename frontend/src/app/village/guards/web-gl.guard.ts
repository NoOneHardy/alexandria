import {DOCUMENT, inject} from '@angular/core'
import {type CanActivateFn, Router} from '@angular/router'
import {VillageFallbackService} from '../../shared/services/village-fallback.service'

export const webGlGuard: CanActivateFn = () => {
  const context = inject(DOCUMENT).createElement('canvas').getContext('webgl2')
  if (context !== null) {
    // Browsers keep only a few contexts alive, and the scene needs one.
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  }
  inject(VillageFallbackService).reportVillageUnavailable()
  return inject(Router).createUrlTree(['/ideas'])
}
