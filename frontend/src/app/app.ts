import {httpResource} from '@angular/common/http'
import {Component, computed, signal} from '@angular/core'
import {MatToolbar} from '@angular/material/toolbar'
import {
  type HealthResponse,
  healthResponseSchema,
} from '@alexandria/common/health'

@Component({
  selector: 'alx-root',
  imports: [MatToolbar],
  templateUrl: './app.html',
})
export class App {
  protected readonly appName = signal('Alexandria')
  private readonly health = httpResource<HealthResponse>(() => '/api/health', {
    parse: (body) => healthResponseSchema.parse(body),
  })
  readonly serverUnavailable = computed(() => this.health.error() !== undefined)
}
