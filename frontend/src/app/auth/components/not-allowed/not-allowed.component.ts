import {Component} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterLink} from '@angular/router'

@Component({
  selector: 'alx-not-allowed',
  imports: [MatButton, RouterLink],
  templateUrl: './not-allowed.component.html'
})
export class NotAllowedComponent {}
