interface SignPresses {
  getSolidSign: () => HTMLElement | undefined
  /** Turns the solid sign see-through again. */
  release: () => void
  stopListening: () => void
}

/**
 * Turns a sign solid while a mouse is over it, or on the first tap, whose click
 * then doesn't reach the sign. The signs are the children of the container.
 */
export function listenForSignPresses(
  container: HTMLElement,
  onChange: () => void
): SignPresses {
  const abort = new AbortController()
  const options = {signal: abort.signal}
  let solidSign: HTMLElement | undefined
  let pressed: {sign: HTMLElement | undefined; byTouch: boolean} | undefined

  const findSign = (target: EventTarget | null): HTMLElement | undefined =>
    [...container.children].find(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        target instanceof Node &&
        child.contains(target)
    )
  const changeSolidSign = (sign: HTMLElement | undefined): void => {
    if (sign === solidSign) return
    solidSign = sign
    onChange()
  }

  container.addEventListener(
    'pointerover',
    ({pointerType, target}) => {
      if (pointerType !== 'touch') changeSolidSign(findSign(target))
    },
    options
  )
  container.addEventListener(
    'pointerout',
    ({pointerType, relatedTarget}) => {
      if (pointerType !== 'touch') changeSolidSign(findSign(relatedTarget))
    },
    options
  )
  // Anywhere, because signs move after a press on the Village, and its click
  // may then land on one.
  document.addEventListener(
    'pointerdown',
    ({pointerType, target}) => {
      pressed = {sign: findSign(target), byTouch: pointerType === 'touch'}
    },
    {...options, capture: true}
  )
  container.addEventListener(
    'click',
    (event) => {
      const sign = findSign(event.target)
      const beganHere = sign !== undefined && pressed?.sign === sign
      if (beganHere && (!pressed?.byTouch || sign === solidSign)) return
      event.preventDefault()
      event.stopPropagation()
      if (beganHere) changeSolidSign(sign)
    },
    {...options, capture: true}
  )

  return {
    getSolidSign: () => solidSign,
    release: () => {
      changeSolidSign(undefined)
    },
    stopListening: () => {
      abort.abort()
    }
  }
}
