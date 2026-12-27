import {beforeEach, describe, expect, it, vi} from 'vitest'
import {listenForSignPresses} from './listen-for-sign-presses'

describe('listenForSignPresses', () => {
  const onChange = vi.fn()
  const onOpen = vi.fn()
  let signs: HTMLElement
  let plants: HTMLElement
  let noise: HTMLElement
  let presses: ReturnType<typeof listenForSignPresses>

  function buildSign(title: string): HTMLElement {
    const sign = document.createElement('a')
    sign.append(
      Object.assign(document.createElement('span'), {textContent: title})
    )
    sign.addEventListener('click', onOpen)
    return sign
  }

  beforeEach(() => {
    vi.clearAllMocks()
    signs = document.createElement('div')
    plants = buildSign('Thirsty plants')
    noise = buildSign('Noise at night')
    signs.append(plants, noise)
    document.body.replaceChildren(signs)
    presses = listenForSignPresses(signs, onChange)
    return presses.stopListening
  })

  // The pointer meets the name inside the sign, not the sign itself.
  function point(
    type: string,
    sign: HTMLElement,
    pointerType: string,
    relatedTarget: HTMLElement | null = null
  ): void {
    sign.firstElementChild?.dispatchEvent(
      new PointerEvent(type, {bubbles: true, pointerType, relatedTarget})
    )
  }

  function press(sign: HTMLElement, pointerType: string): MouseEvent {
    point('pointerover', sign, pointerType)
    point('pointerdown', sign, pointerType)
    const click = new MouseEvent('click', {bubbles: true, cancelable: true})
    sign.firstElementChild?.dispatchEvent(click)
    return click
  }

  it('turns a sign solid while a mouse is over it, and opens it on the first click', () => {
    point('pointerover', plants, 'mouse')
    expect(presses.getSolidSign()).toBe(plants)

    press(plants, 'mouse')
    expect(onOpen).toHaveBeenCalledOnce()

    point('pointerout', plants, 'mouse', signs)
    expect(presses.getSolidSign()).toBe(undefined)
  })

  it('tells only when another sign or none is solid', () => {
    point('pointerover', plants, 'mouse')
    point('pointerover', plants, 'mouse')
    expect(onChange).toHaveBeenCalledOnce()

    presses.release()
    presses.release()
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('keeps a sign solid while the mouse moves within it', () => {
    point('pointerover', plants, 'mouse')
    point('pointerout', plants, 'mouse', plants)

    expect(presses.getSolidSign()).toBe(plants)
  })

  it('turns a sign solid on the first tap and opens it on the second', () => {
    expect(press(plants, 'touch').defaultPrevented).toBe(true)
    expect(presses.getSolidSign()).toBe(plants)
    point('pointerout', plants, 'touch')
    expect(presses.getSolidSign()).toBe(plants)
    expect(onOpen).not.toHaveBeenCalled()

    expect(press(plants, 'touch').defaultPrevented).toBe(false)
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('takes a tap on another sign for its first', () => {
    press(plants, 'touch')
    press(noise, 'touch')

    expect(presses.getSolidSign()).toBe(noise)
    expect(onOpen).not.toHaveBeenCalled()
  })

  it('needs two taps again once the sign was released', () => {
    press(plants, 'touch')

    presses.release()
    expect(presses.getSolidSign()).toBe(undefined)
    press(plants, 'touch')
    expect(onOpen).not.toHaveBeenCalled()
  })

  it('ignores a click whose press began elsewhere, before the sign moved under the finger', () => {
    const clickAfterPressElsewhere = () => {
      signs.dispatchEvent(
        new PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch'})
      )
      const click = new MouseEvent('click', {bubbles: true, cancelable: true})
      plants.dispatchEvent(click)
      return click
    }

    expect(clickAfterPressElsewhere().defaultPrevented).toBe(true)
    expect(presses.getSolidSign()).toBeUndefined()

    press(plants, 'touch')
    expect(clickAfterPressElsewhere().defaultPrevented).toBe(true)
    expect(onOpen).not.toHaveBeenCalled()
  })

  it('leaves the signs alone once it stops listening', () => {
    presses.stopListening()

    expect(press(plants, 'touch').defaultPrevented).toBe(false)
    point('pointerover', noise, 'mouse')
    expect(presses.getSolidSign()).toBeUndefined()
  })
})
