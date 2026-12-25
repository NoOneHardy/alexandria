import type {MeasuredElement} from './measured-element.ts'

// Runs in the browser, so it can't use anything from outside its own body.
export function measureElement(found: Element): MeasuredElement {
  // An invisible checkbox lies over the one that is drawn beside it.
  const drawnBeside =
    getComputedStyle(found).opacity === '0'
      ? [...(found.parentElement?.children ?? [])].find(
          (sibling) =>
            Number.parseFloat(getComputedStyle(sibling).borderLeftWidth) > 0
        )
      : undefined
  const element = drawnBeside ?? found
  const round = (value: number): number => Math.round(value * 100) / 100
  const parsePx = (value: string): number => Number.parseFloat(value) || 0

  // The app and the prototypes write the same color in different ways.
  const readColor = (color: string): string => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d')
    if (context === null) throw new Error('The browser gave no canvas.')
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(
      0,
      0,
      1,
      1
    ).data
    if (alpha === 0) return 'none'
    const channels =
      alpha === 255 ? [red, green, blue] : [red, green, blue, alpha]
    return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
  }

  const box = element.getBoundingClientRect()
  const style = getComputedStyle(element)
  const measured = {
    left: box.left + scrollX,
    right: box.right + scrollX,
    top: box.top + scrollY,
    bottom: box.bottom + scrollY
  }

  if (element instanceof SVGSVGElement) {
    const shape = element.querySelector(
      'path, line, polyline, polygon, circle, rect'
    )
    const shapeStyle = getComputedStyle(shape ?? element)
    const drawnAsLines = shapeStyle.stroke !== 'none'
    const {viewBox} = element
    const scale =
      viewBox.baseVal.width > 0 ? box.width / viewBox.baseVal.width : 1
    return {
      ...measured,
      values: {
        width: round(box.width),
        height: round(box.height),
        'icon color': readColor(
          drawnAsLines ? shapeStyle.stroke : shapeStyle.fill
        ),
        'icon line width': drawnAsLines
          ? `${String(round(parsePx(shapeStyle.strokeWidth) * scale))}px`
          : 'filled',
        'icon line ends': drawnAsLines ? shapeStyle.strokeLinecap : 'filled'
      }
    }
  }

  const FIELD =
    'input:not([type=checkbox], [type=radio]), textarea, select, [role=combobox]'

  // What stands inside, whichever elements hold it: the app and the prototypes
  // nest their markup differently, so the padding of one element says little.
  const textBoxes: DOMRect[] = []
  const iconBoxes: DOMRect[] = []
  // Neither what only a screen reader gets nor what waits beside the window.
  const isSeen = ({width, height, right}: DOMRect): boolean =>
    width > 1 && height > 1 && right > 0
  const collect = (parent: Element): void => {
    for (const node of parent.childNodes) {
      if (node instanceof SVGSVGElement) {
        const iconBox = node.getBoundingClientRect()
        if (isSeen(iconBox)) iconBoxes.push(iconBox)
      } else if (node instanceof Element) {
        const {clipPath, visibility} = getComputedStyle(node)
        const hidden = clipPath !== 'none' || visibility === 'hidden'
        if (!hidden) collect(node)
      } else if (node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim()) {
        const range = document.createRange()
        range.selectNodeContents(node)
        textBoxes.push(...[...range.getClientRects()].filter(isSeen))
      }
    }
  }
  collect(element)

  const inside: MeasuredElement['values'] = {}
  const contents = [...textBoxes, ...iconBoxes]
  // A field may be a box with the control inside; its text starts in the control.
  const controls = element.querySelectorAll(FIELD)
  const control = element.matches(FIELD)
    ? element
    : controls.length === 1 && element.querySelector('button') === null
      ? controls[0]
      : undefined
  if (control !== undefined) {
    const controlBox = control.getBoundingClientRect()
    const controlStyle = getComputedStyle(control)
    inside['space inside left'] = round(
      controlBox.left -
        box.left +
        parsePx(controlStyle.borderLeftWidth) +
        parsePx(controlStyle.paddingLeft)
    )
    inside['space inside top'] = round(
      controlBox.top -
        box.top +
        parsePx(controlStyle.borderTopWidth) +
        parsePx(controlStyle.paddingTop)
    )
  } else if (contents.length > 0) {
    inside['space inside left'] = round(
      Math.min(...contents.map(({left}) => left)) - box.left
    )
    inside['space inside top'] = round(
      Math.min(...contents.map(({top}) => top)) - box.top
    )
  }
  const [icon, secondIcon] = iconBoxes
  if (
    element.matches('a, button, label, li, p') &&
    icon !== undefined &&
    secondIcon === undefined &&
    textBoxes.length > 0
  ) {
    inside['space beside the icon'] = round(
      Math.min(
        ...textBoxes.map(({left, right}) =>
          left >= icon.left ? left - icon.right : icon.left - right
        )
      )
    )
  }

  let surface: Element | null = element
  while (
    surface !== null &&
    readColor(getComputedStyle(surface).backgroundColor) === 'none'
  ) {
    surface = surface.parentElement
  }

  // The line may be drawn by a piece inside that starts in the same corner.
  const drawsLine = (candidate: Element): boolean =>
    parsePx(getComputedStyle(candidate).borderLeftWidth) > 0
  const startsInTheCorner = (candidate: Element): boolean => {
    const {left, top, height} = candidate.getBoundingClientRect()
    return (
      Math.abs(left - box.left) < 1 &&
      Math.abs(top - box.top) < 1 &&
      Math.abs(height - box.height) < 1
    )
  }
  const linePiece =
    control === undefined || drawsLine(element)
      ? undefined
      : [...element.querySelectorAll('*')].find(
          (candidate) => startsInTheCorner(candidate) && drawsLine(candidate)
        )
  const pieceStyle =
    linePiece === undefined ? undefined : getComputedStyle(linePiece)

  const describeLine = (width: string, line: string, color: string): string =>
    parsePx(width) === 0 || line === 'none' || readColor(color) === 'none'
      ? 'none'
      : `${String(round(parsePx(width)))}px ${line} ${readColor(color)}`
  const sides = (['Top', 'Right', 'Bottom', 'Left'] as const).map(
    (side) =>
      [
        side.toLowerCase(),
        describeLine(
          style[`border${side}Width`],
          style[`border${side}Style`],
          style[`border${side}Color`]
        )
      ] as const
  )
  const [[, topLine] = ['', 'none']] = sides
  const ownBorder = sides.every(([, line]) => line === topLine)
    ? topLine
    : sides
        .filter(([, line]) => line !== 'none')
        .map(([side, line]) => `${side} ${line}`)
        .join(', ')
  const border =
    pieceStyle === undefined
      ? ownBorder
      : describeLine(
          pieceStyle.borderLeftWidth,
          pieceStyle.borderLeftStyle,
          pieceStyle.borderLeftColor
        )
  // A shadow without an offset and a blur is a line around the element.
  const [, shadowColor = '', shadowWidth = ''] =
    /^(.+?\)|#\S+) 0px 0px 0px ([\d.]+px)(?: inset)?$/.exec(style.boxShadow) ??
    []
  // The focus outline belongs to the state, not to the look of the part.
  const outline = element.matches(':focus')
    ? 'none'
    : shadowWidth === ''
      ? describeLine(style.outlineWidth, style.outlineStyle, style.outlineColor)
      : describeLine(shadowWidth, 'solid', shadowColor)

  const corners =
    pieceStyle === undefined
      ? [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius
        ]
      : [pieceStyle.borderTopLeftRadius]
  // The prototypes embed Figtree under the name "App", and the app loads it as
  // a variable font.
  const family = (style.fontFamily.split(',')[0] ?? '')
    .replace(/["']/g, '')
    .replace(/^(?:App|Figtree Variable)$/, 'Figtree')

  // The box around a control may have a font of its own that nothing uses.
  const styleOfText = getComputedStyle(control ?? element)
  const font: MeasuredElement['values'] = {
    'font family': family,
    'font size': styleOfText.fontSize,
    'font weight': styleOfText.fontWeight,
    'line height':
      styleOfText.lineHeight === 'normal'
        ? 'normal'
        : `${String(round(parsePx(styleOfText.lineHeight)))}px`,
    'letter spacing': `${String(round(parsePx(styleOfText.letterSpacing)))}px`,
    underline: styleOfText.textDecorationLine.includes('underline')
      ? `${styleOfText.textDecorationThickness}, ${styleOfText.textUnderlineOffset} below`
      : 'none',
    'text color': readColor(styleOfText.color)
  }
  const showsText = textBoxes.length > 0 || control !== undefined

  return {
    ...measured,
    values: {
      width: round(box.width),
      height: round(box.height),
      ...inside,
      ...(showsText ? font : {}),
      background:
        surface === null
          ? 'none'
          : readColor(getComputedStyle(surface).backgroundColor),
      border: outline === 'none' ? border : `${border}, outline ${outline}`,
      corners: corners.every((corner) => corner === corners[0])
        ? (corners[0] ?? '')
        : corners.join(' ')
    }
  }
}
