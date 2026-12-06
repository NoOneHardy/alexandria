import type {Routes} from '@angular/router'
import {authGuard} from './auth/auth-guard'
import {ConnectPage} from './auth/connect-page'
import {LoginPage} from './auth/login-page'
import {NotAllowedPage} from './auth/not-allowed-page'
import {Shell} from './shell/shell'

export const routes: Routes = [
  {path: 'login', component: LoginPage, title: 'Log in · Alexandria'},
  {
    path: 'not-allowed',
    component: NotAllowedPage,
    title: 'Not allowed · Alexandria'
  },
  {
    path: 'connect/:interactionUid',
    component: ConnectPage,
    title: 'Connect an Agent · Alexandria'
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    title: 'Alexandria',
    children: []
  },
  {path: '**', redirectTo: ''}
]
