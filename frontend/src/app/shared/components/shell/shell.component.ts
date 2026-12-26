import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {loginReasonSchema} from '@alexandria/common/login-reason-schema'
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild
} from '@angular/core'
import {Router, RouterLink, RouterOutlet} from '@angular/router'
import {IconComponent} from '../icon/icon.component'
import {MessageComponent} from '../message/message.component'
import {MenuTriggerDirective} from '../../directives/menu-trigger.directive'
import type {SheetName} from '../../models/sheet-name'
import {PageFocusService} from '../../services/page-focus.service'
import {ScreenSizeService} from '../../services/screen-size.service'
import {SessionService} from '../../services/session.service'
import {SheetService} from '../../services/sheet.service'
import {ThemeService} from '../../services/theme.service'

const SCREENS = [
  {name: 'Ideas', path: 'ideas'},
  {name: 'Problems', path: 'problems'},
  {name: 'Proposals', path: 'proposals'},
  {name: 'Village', path: 'village'}
] as const

@Component({
  selector: 'alx-shell',
  imports: [
    CdkMenu,
    CdkMenuItem,
    IconComponent,
    MenuTriggerDirective,
    MessageComponent,
    RouterLink,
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
  protected readonly screens = SCREENS
  protected readonly shownScreen = computed(() => {
    const [area, ...below] = this.sheets.getScreenPath().split('/')
    // An Idea has a page of its own, which leads back to the list.
    if (area === 'ideas' && below.length > 0) return undefined
    return SCREENS.find(({path}) => path === area)
  })
  protected readonly onPhone = inject(ScreenSizeService).onPhone
  protected readonly account = this.session.account
  protected readonly mode = this.theme.mode

  constructor() {
    afterNextRender(() => {
      this.sheets.returnFocusTo(this.captureButton().nativeElement)
    })
  }

  protected openSheet(sheet: SheetName): void {
    void this.sheets.open(sheet)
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

  protected openScreen(path: string): void {
    void this.router.navigate(['/', path])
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
