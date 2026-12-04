import { Component, signal } from '@angular/core'
import { MatToolbar } from '@angular/material/toolbar'

@Component({
  selector: 'app-root',
  imports: [MatToolbar],
  templateUrl: './app.html',
})
export class App {
  protected readonly appName = signal('Alexandria')
}
