import type {ViewFrame} from '../models/view-frame'

// How much of the canvas's width stays clear at each edge.
const EDGE_MARGIN_PER_WIDTH = 0.03
const WIDEST_EDGE_MARGIN_PX = 40
const GAP_BESIDE_CONTROLS_PX = 8
// A card wider than this lies along the bottom edge, any other at the side.
const WIDEST_CARD_BESIDE_PER_WIDTH = 0.6

/**
 * How much of the canvas its buttons and the card leave free. The styles alone
 * say where they lie: the buttons as a row along the top, or as a column at the
 * left or the right edge, the card at the right or the bottom edge, and the
 * timeline along the bottom edge.
 */
export function readViewFrame(
  canvas: HTMLCanvasElement,
  tools: HTMLElement,
  card: HTMLElement | undefined,
  timeline: HTMLElement | undefined
): ViewFrame {
  const canvasBounds = canvas.getBoundingClientRect()
  const toolBounds = tools.getBoundingClientRect()
  const margin = Math.min(
    canvasBounds.width * EDGE_MARGIN_PER_WIDTH,
    WIDEST_EDGE_MARGIN_PX
  )
  const padding = {left: margin, right: margin, top: margin, bottom: margin}
  const spaceLeft = toolBounds.left - canvasBounds.left
  const spaceRight = canvasBounds.right - toolBounds.right
  if (toolBounds.width > toolBounds.height) {
    padding.top = toolBounds.bottom - canvasBounds.top + GAP_BESIDE_CONTROLS_PX
  } else if (spaceLeft < spaceRight) {
    padding.left = toolBounds.right - canvasBounds.left + GAP_BESIDE_CONTROLS_PX
  } else {
    padding.right =
      canvasBounds.right - toolBounds.left + GAP_BESIDE_CONTROLS_PX
  }
  const timelineBounds = timeline?.getBoundingClientRect()
  // On little height the card takes its place.
  if (timelineBounds !== undefined && timelineBounds.height > 0) {
    padding.bottom =
      canvasBounds.bottom - timelineBounds.top + GAP_BESIDE_CONTROLS_PX
  }
  if (card !== undefined) {
    const cardBounds = card.getBoundingClientRect()
    if (cardBounds.width > canvasBounds.width * WIDEST_CARD_BESIDE_PER_WIDTH) {
      padding.bottom =
        canvasBounds.bottom - cardBounds.top + GAP_BESIDE_CONTROLS_PX
    } else {
      padding.right = Math.max(
        padding.right,
        canvasBounds.right - cardBounds.left + GAP_BESIDE_CONTROLS_PX
      )
    }
  }
  return {
    viewport: {width: canvas.clientWidth, height: canvas.clientHeight},
    padding
  }
}
