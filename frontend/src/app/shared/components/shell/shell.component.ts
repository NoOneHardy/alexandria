import {loginReasonSchema} from '@alexandria/common/login-reason-schema'
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild
} from '@angular/core'
import {MatButton, MatIconButton} from '@angular/material/button'
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router'
import {IconComponent} from '../icon/icon.component'
import {MessageComponent} from '../message/message.component'
import {PageFocusService} from '../../services/page-focus.service'
import {SessionService} from '../../services/session.service'
import {SheetService} from '../../services/sheet.service'
import {ThemeService} from '../../services/theme.service'

@Component({
  selector: 'alx-shell',
  imports: [
    IconComponent,
    MatButton,
    MatIconButton,
    MessageComponent,
    RouterLink,
    RouterLinkActive,
    RouterOutlet
  ],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss'
})
export class ShellComponent {
  private readonly pageFocus = inject(PageFocusService)
  private readonly session = inject(SessionService)
  private readonly router = inject(Router)
  private readonly theme = inject(ThemeService)
  private readonly sheets = inject(SheetService)
  private readonly captureButton = viewChild.required<
    string,
    ElementRef<HTMLElement>
  >('captureButton', {read: ElementRef})
  protected readonly ideasShown = computed(() => this.sheets.covers('ideas'))
  protected readonly account = this.session.account
  protected readonly mode = this.theme.mode

  constructor() {
    afterNextRender(() => {
      this.sheets.returnFocusTo(this.captureButton().nativeElement)
    })
  }

  protected openCapture(): void {
    void this.sheets.open('capture')
  }

  // The router leaves the focus on the link, so Tab would go through the
  // navigation that the person wants to skip.
  protected skipToList(main: HTMLElement): void {
    main.focus()
  }

  // Holds the focus while the page loads, until its heading or its load error
  // takes over.
  protected moveFocusToMain(main: HTMLElement): void {
    this.pageFocus.moveAfterPageChange(main)
  }

  protected toggleMode(): void {
    this.theme.toggle()
  }

  protected async logOut(): Promise<void> {
    await this.session.logOut()
    await this.router.navigate(['/login'], {
      queryParams: {reason: loginReasonSchema.enum['logged-out']}
    })
  }
}
