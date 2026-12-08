import {httpResource} from '@angular/common/http'
import {Injectable, computed} from '@angular/core'
import {
  type HealthResponse,
  healthResponseSchema
} from '@alexandria/common/health-response-schema'

@Injectable({providedIn: 'root'})
export class HealthService {
  private readonly health = httpResource<HealthResponse>(() => '/api/health', {
    parse: (body) => healthResponseSchema.parse(body)
  })
  readonly serverUnavailable = computed(() => this.health.error() !== undefined)
}
