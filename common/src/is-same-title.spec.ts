import {describe, expect, it} from 'vitest'
import {isSameTitle} from './is-same-title.ts'

describe('isSameTitle', () => {
  it.each([
    {title: 'Tea-minded kettle', other: ' TEA-minded Kettle ', same: true},
    {title: 'Äpfel', other: 'ÄPFEL', same: true},
    {title: 'Äpfel', other: 'äpfel', same: true},
    {title: 'Äpfel', other: 'A\u0308pfel', same: true},
    {title: 'Äpfel', other: 'Apfel', same: false},
    {title: 'Kettle', other: 'Kettles', same: false}
  ])('$title and $other: $same', ({title, other, same}) => {
    expect(isSameTitle(title, other)).toBe(same)
  })
})
