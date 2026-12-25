// The canvas in pixels, and how much of each edge the controls on it need.
export interface ViewFrame {
  viewport: {width: number; height: number}
  padding: {left: number; right: number; top: number; bottom: number}
}
