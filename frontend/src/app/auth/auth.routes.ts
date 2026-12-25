import type {Routes} from '@angular/router'
import {BROKEN_CONNECT_REQUEST_PAGE_PATH} from '@alexandria/common/broken-connect-request-page-path'
import {BrokenConnectRequestComponent} from './components/broken-connect-request/broken-connect-request.component'
import {ConnectRequestComponent} from './components/connect-request/connect-request.component'
import {LoginComponent} from './components/login/login.component'
import {NotAllowedComponent} from './components/not-allowed/not-allowed.component'

export const authRoutes: Routes = [
  {path: 'login', component: LoginComponent, title: 'Log in · Alexandria'},
  {
    path: 'not-allowed',
    component: NotAllowedComponent,
    title: 'Not let in · Alexandria'
  },
  {
    // The router's paths have no leading slash.
    path: BROKEN_CONNECT_REQUEST_PAGE_PATH.slice(1),
    component: BrokenConnectRequestComponent,
    title: 'Connect an Agent · Alexandria'
  },
  {
    path: 'connect/:interactionUid',
    component: ConnectRequestComponent,
    title: 'Connect an Agent · Alexandria'
  }
]
