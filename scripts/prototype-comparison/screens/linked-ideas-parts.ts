import type {ComparedPart} from '../compared-part.ts'
import {confirmationParts} from './confirmation-parts.ts'

/** The dialog that names the Ideas that keep a Problem from being deleted. */
export const linkedIdeasParts: readonly ComparedPart[] = [
  ...confirmationParts
    .filter(({name}) => !['Text of the dialog', 'Delete'].includes(name))
    .map((part): ComparedPart =>
      part.name === 'Change nothing'
        ? {...part, alongside: undefined, below: 'Linked Ideas'}
        : part
    ),
  {
    name: 'Linked Ideas',
    alongside: 'Title of the dialog',
    app: '.alx-dialog ul',
    prototype: 'dialog[open] .dlist',
    leaveOut: ['height', 'distance from the top of the part beside it']
  },
  {
    name: 'First linked Idea',
    alongside: 'Linked Ideas',
    app: '.alx-dialog li',
    prototype: 'dialog[open] .dlist li'
  },
  {
    name: 'Title of the first linked Idea',
    alongside: 'First linked Idea',
    app: '.alx-dialog .alx-match-title',
    prototype: 'dialog[open] .dlist b',
    leaveOut: ['width']
  },
  {
    name: 'Stage of the first linked Idea',
    alongside: 'First linked Idea',
    app: '.alx-dialog .alx-match-note',
    prototype: 'dialog[open] .dlist small',
    leaveOut: ['width']
  },
  {
    name: 'Review',
    alongside: 'Change nothing',
    after: 'Change nothing',
    app: '.alx-dialog .alx-button-filled',
    prototype: 'dialog[open] .btn.pri',
    // One Idea or several.
    leaveOut: ['width']
  }
]
