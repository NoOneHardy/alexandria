import {Pipe, type PipeTransform} from '@angular/core'

@Pipe({name: 'linkHost'})
export class LinkHostPipe implements PipeTransform {
  /** The site a link leads to, which is the short form a list shows. */
  transform(link: string): string {
    return URL.canParse(link) ? new URL(link).host.replace(/^www\./, '') : link
  }
}
