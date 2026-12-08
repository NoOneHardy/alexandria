import type {Routes} from '@angular/router'
import {ShellComponent} from './shared/components/shell/shell.component'
import {authGuard} from './shared/guards/auth.guard'

export const routes: Routes = [
  {
    path: '',
    loadChildren: () =>
      import('./auth/auth.routes').then(({authRoutes}) => authRoutes)
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    title: 'Alexandria',
    children: []
  },
  {path: '**', redirectTo: ''}
]
