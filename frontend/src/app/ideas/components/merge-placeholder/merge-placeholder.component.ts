import {Component} from '@angular/core'

/** Stands in for the comparison of a Merge while it is loading. */
@Component({
  selector: 'alx-merge-placeholder',
  templateUrl: './merge-placeholder.component.html',
  styleUrl: './merge-placeholder.component.scss',
  host: {class: 'alx-merge-columns', 'aria-busy': 'true'}
})
export class MergePlaceholderComponent {}
