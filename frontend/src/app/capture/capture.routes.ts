import type {Routes} from '@angular/router'
import {CaptureIdeaComponent} from './components/capture-idea/capture-idea.component'
import {RelatedIdeaComponent} from './components/related-idea/related-idea.component'

export const captureRoutes: Routes = [
  {
    path: '',
    component: CaptureIdeaComponent,
    children: [{path: 'ideas/:ideaId', component: RelatedIdeaComponent}]
  }
]
