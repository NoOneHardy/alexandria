import {Component, inject} from '@angular/core'
import {RouterOutlet} from '@angular/router'
import {HealthService} from './shared/services/health.service'

@Component({
  selector: 'alx-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html'
})
export class AppComponent {
  private readonly health = inject(HealthService)
  protected readonly serverUnavailable = this.health.serverUnavailable
}
