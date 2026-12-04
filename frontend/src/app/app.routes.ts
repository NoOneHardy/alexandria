import type {Routes} from '@angular/router'
import {authGuard} from './auth/auth-guard'
import {LoginPage} from './auth/login-page'
import {NotAllowedPage} from './auth/not-allowed-page'
import {Shell} from './shell/shell'

export const routes: Routes = [
  {path: 'login', component: LoginPage, title: 'Log in · Alexandria'},
  {
    path: 'not-allowed',
    component: NotAllowedPage,
    title: 'Not allowed · Alexandria',
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    title: 'Alexandria',
    children: [],
  },
  {path: '**', redirectTo: ''},
]
