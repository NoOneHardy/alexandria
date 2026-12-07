import {httpResource} from '@angular/common/http'
import {Component, computed} from '@angular/core'
import {RouterOutlet} from '@angular/router'
import {
  type HealthResponse,
  healthResponseSchema
} from '@alexandria/common/health-response-schema'

@Component({
  selector: 'alx-root',
  imports: [RouterOutlet],
  templateUrl: './app.html'
})
export class App {
  private readonly health = httpResource<HealthResponse>(() => '/api/health', {
    parse: (body) => healthResponseSchema.parse(body)
  })
  readonly serverUnavailable = computed(() => this.health.error() !== undefined)
}
