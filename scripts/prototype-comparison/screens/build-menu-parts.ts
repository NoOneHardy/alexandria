import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** The open menu of a button in a row, with these entries from the top. */
export const buildMenuParts = (
  button: ComparedPart['app'],
  entries: readonly {name: string; hint?: string}[]
): ComparedPart[] => [
  {
    name: 'Button of the menu',
    below: 'window',
    ...findOnBothSides(button),
    // It depends on the content above.
    leaveOut: ['space above']
  },
  {
    name: 'Menu',
    below: 'Button of the menu',
    app: '.alx-menu',
    prototype: '.menu'
  },
  ...entries.flatMap(({name, hint}, index): ComparedPart[] => [
    {
      name,
      ...(index === 0
        ? {alongside: 'Menu'}
        : {below: entries[index - 1]?.name ?? 'Menu'}),
      app: (page) => page.getByRole('menuitem', {name}),
      prototype: (page) => page.locator('.menu').getByRole('button', {name})
    },
    {
      name: `Icon of ${name}`,
      alongside: name,
      app: (page) => page.getByRole('menuitem', {name}).locator('svg'),
      prototype: (page) =>
        page.locator('.menu').getByRole('button', {name}).locator('svg')
    },
    ...(hint === undefined
      ? []
      : [
          {
            name: `Hint of ${name}`,
            alongside: name,
            app: (page) =>
              page.getByRole('menuitem').getByText(hint, {exact: true}),
            prototype: (page) =>
              page.locator('.menu').getByText(hint, {exact: true})
          } satisfies ComparedPart
        ])
  ])
]
