import type {Color} from 'three'

// Reads the current theme's colour of a CSS custom property.
export type ReadColour = (token: string) => Color
