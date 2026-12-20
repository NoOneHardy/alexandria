import {Component} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterLink} from '@angular/router'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'

@Component({
  selector: 'alx-not-allowed',
  imports: [MatButton, PageFocusDirective, RouterLink],
  templateUrl: './not-allowed.component.html'
})
export class NotAllowedComponent {}
