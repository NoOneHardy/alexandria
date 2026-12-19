import type {Routes} from '@angular/router'
import {VillageComponent} from './components/village/village.component'
import {webGlGuard} from './guards/web-gl.guard'

export const villageRoutes: Routes = [
  {
    path: '',
    component: VillageComponent,
    canActivate: [webGlGuard],
    title: 'Village · Alexandria'
  }
]
