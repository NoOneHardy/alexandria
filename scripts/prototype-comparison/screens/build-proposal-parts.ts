import type {ComparedPart} from '../compared-part.ts'

/** A Core Statement Proposal, up to its decision. */
export const buildProposalParts = (): ComparedPart[] => [
  {
    name: 'Core Statement',
    below: 'window',
    app: '.core-statement',
    prototype: '.core',
    leaveOut: ['height']
  },
  {
    name: 'Proposal',
    below: 'Core Statement',
    app: 'alx-core-statement-proposal article',
    prototype: '.proposal',
    leaveOut: ['height']
  },
  {
    name: 'Heading of the Proposal',
    alongside: 'Proposal',
    app: 'alx-core-statement-proposal h2',
    prototype: '.proposal h2',
    leaveOut: ['width', 'height']
  },
  {
    name: 'Changes',
    below: 'Heading of the Proposal',
    app: '.changes',
    prototype: '.diff',
    leaveOut: ['width', 'height']
  },
  {
    name: 'Added words',
    alongside: 'Changes',
    app: '.changes ins',
    prototype: '.diff ins',
    leaveOut: [
      'width',
      'height',
      'space inside left',
      'distance from the left',
      'distance from the top of the part beside it'
    ]
  },
  {
    name: 'Reason',
    below: 'Changes',
    app: 'alx-core-statement-proposal .reason p',
    prototype: '.proposal .prose p',
    leaveOut: ['width', 'height']
  },
  {
    name: 'What stays',
    below: 'Reason',
    app: 'alx-core-statement-proposal .unchanged',
    prototype: '.proposal > p.muted',
    leaveOut: ['width']
  }
]
