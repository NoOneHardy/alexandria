import { httpResource } from '@angular/common/http'
import { Component, signal } from '@angular/core'
import { MatToolbar } from '@angular/material/toolbar'
import {
  type HealthResponse,
  healthResponseSchema,
} from '@alexandria/common/health'

@Component({
  selector: 'app-root',
  imports: [MatToolbar],
  templateUrl: './app.html',
})
export class App {
  protected readonly appName = signal('Alexandria')
  protected readonly health = httpResource<HealthResponse>(
    () => '/api/health',
    { parse: (body) => healthResponseSchema.parse(body) },
  )
}
