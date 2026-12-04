import {Component} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterLink} from '@angular/router'

@Component({
  selector: 'alx-not-allowed-page',
  imports: [MatButton, RouterLink],
  template: `
    <main>
      <h1>Not allowed</h1>
      <p>
        Your account is not allowed into this Alexandria instance. Ask its owner
        to add your numeric GitHub user ID to the allow list.
      </p>
      <a matButton routerLink="/login">Log in with another account</a>
    </main>
  `,
})
export class NotAllowedPage {}
