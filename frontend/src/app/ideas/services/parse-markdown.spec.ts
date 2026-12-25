import {describe, expect, it} from 'vitest'
import {parseMarkdown} from './parse-markdown'

const TRACKER_ADDRESS = 'https://tracker.example/pixel.png'

describe('parseMarkdown', () => {
  it('reads headings, text, lists, quotes and code', () => {
    expect(
      parseMarkdown(
        '# Kettle\n\nBoils **green** tea at `80`.\n\n3. Heat\n4. Pour\n\n> Slowly\n\n---\n\n```sh\nboil\n```'
      )
    ).toEqual([
      {kind: 'heading', level: 1, content: [{kind: 'text', text: 'Kettle'}]},
      {
        kind: 'paragraph',
        content: [
          {kind: 'text', text: 'Boils '},
          {kind: 'strong', content: [{kind: 'text', text: 'green'}]},
          {kind: 'text', text: ' tea at '},
          {kind: 'code', text: '80'},
          {kind: 'text', text: '.'}
        ]
      },
      {
        kind: 'list',
        start: 3,
        items: [
          [{kind: 'paragraph', content: [{kind: 'text', text: 'Heat'}]}],
          [{kind: 'paragraph', content: [{kind: 'text', text: 'Pour'}]}]
        ]
      },
      {
        kind: 'quote',
        blocks: [{kind: 'paragraph', content: [{kind: 'text', text: 'Slowly'}]}]
      },
      {kind: 'rule'},
      {kind: 'code', text: 'boil'}
    ])
  })

  it('shows an image as a link, also one by reference', () => {
    const imageLink = {
      kind: 'link',
      address: TRACKER_ADDRESS,
      content: [{kind: 'text', text: 'Image: Kettle'}]
    }

    expect(parseMarkdown(`![Kettle](${TRACKER_ADDRESS})`)).toEqual([
      {kind: 'paragraph', content: [imageLink]}
    ])
    expect(parseMarkdown(`![Kettle][k]\n\n[k]: ${TRACKER_ADDRESS}`)).toEqual([
      {kind: 'paragraph', content: [imageLink]}
    ])
  })

  it('names an image without a description by its address', () => {
    expect(parseMarkdown(`![](${TRACKER_ADDRESS})`)).toEqual([
      {
        kind: 'paragraph',
        content: [
          {
            kind: 'link',
            address: TRACKER_ADDRESS,
            content: [{kind: 'text', text: `Image: ${TRACKER_ADDRESS}`}]
          }
        ]
      }
    ])
  })

  it('keeps an image in a link as text, so that no link holds another', () => {
    expect(
      parseMarkdown(`[![Build](${TRACKER_ADDRESS})](https://ci.example/)`)
    ).toEqual([
      {
        kind: 'paragraph',
        content: [
          {
            kind: 'link',
            address: 'https://ci.example/',
            content: [{kind: 'text', text: 'Image: Build'}]
          }
        ]
      }
    ])
  })

  it('keeps HTML as the text it was written as', () => {
    const image = `<img src="${TRACKER_ADDRESS}">`
    const script = '<script src="https://tracker.example/x.js"></script>'

    expect(parseMarkdown(`${script}\n\nBoils ${image} water`)).toEqual([
      {kind: 'paragraph', content: [{kind: 'text', text: script}]},
      {
        kind: 'paragraph',
        content: [
          {kind: 'text', text: 'Boils '},
          {kind: 'text', text: image},
          {kind: 'text', text: ' water'}
        ]
      }
    ])
  })

  it.each(['javascript:alert(1)', 'data:text/html,hi', '/ideas/1'])(
    'shows only the text of a link to %s',
    (address) => {
      expect(parseMarkdown(`[Kettle](${address})`)).toEqual([
        {kind: 'paragraph', content: [{kind: 'text', text: 'Kettle'}]}
      ])
    }
  )

  it('takes the first of two addresses with the same name', () => {
    expect(
      parseMarkdown('[Kettle][k]\n\n[k]: http://first/\n[k]: http://second/')
    ).toMatchObject([{content: [{kind: 'link', address: 'http://first/'}]}])
  })

  it.each([
    ['quotes', `${'>'.repeat(3000)} Kettle`],
    ['emphasis', `${'*a '.repeat(500)}${'b* '.repeat(500)}`]
  ])('reads very deeply nested %s without failing', (_, markdown) => {
    const read = JSON.stringify(parseMarkdown(markdown))

    expect(read.match(/"kind":"(quote|emphasis)"/g)?.length).toBeLessThan(21)
  })

  it('follows links by reference and to a mail address', () => {
    expect(
      parseMarkdown('[Kettle][k] <ada@example.com>\n\n[K]: http://nas/wiki')
    ).toEqual([
      {
        kind: 'paragraph',
        content: [
          {
            kind: 'link',
            address: 'http://nas/wiki',
            content: [{kind: 'text', text: 'Kettle'}]
          },
          {kind: 'text', text: ' '},
          {
            kind: 'link',
            address: 'mailto:ada@example.com',
            content: [{kind: 'text', text: 'ada@example.com'}]
          }
        ]
      }
    ])
  })
})
