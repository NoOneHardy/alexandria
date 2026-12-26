import type {ComparedPart} from '../compared-part.ts'

interface CardParts {
  /** The name of the button or link that makes the decision. */
  action: string
  /** The part that stands above it. */
  belowOnDesktop: string
}

/** The filled button of the card, with "Next" beside or below it. */
export const buildCardActionParts = ({
  action,
  belowOnDesktop
}: CardParts): ComparedPart[] => [
  {
    name: action,
    app: 'alx-needs-you-card .alx-button-filled',
    prototype: '.lead .btn.pri',
    below: belowOnDesktop
  },
  {
    name: 'Next',
    app: 'button.next',
    prototype: '.lead .nxt',
    below: action,
    // It ends where the Title of the next Idea does.
    leaveOut: ['width', 'distance from the left', 'space above']
  },
  {
    name: 'Arrow of Next',
    app: 'button.next svg',
    prototype: '.lead .nxt svg',
    alongside: 'Next'
  }
]
