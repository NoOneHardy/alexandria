import type {Routes} from '@angular/router'
import {ConnectRequestComponent} from './components/connect-request/connect-request.component'
import {LoginComponent} from './components/login/login.component'
import {NotAllowedComponent} from './components/not-allowed/not-allowed.component'

export const authRoutes: Routes = [
  {path: 'login', component: LoginComponent, title: 'Log in · Alexandria'},
  {
    path: 'not-allowed',
    component: NotAllowedComponent,
    title: 'Not allowed · Alexandria'
  },
  {
    path: 'connect/:interactionUid',
    component: ConnectRequestComponent,
    title: 'Connect an Agent · Alexandria'
  }
]
