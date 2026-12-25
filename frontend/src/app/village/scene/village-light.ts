import type {ThemeMode} from '../../shared/models/theme-mode'

interface Light {
  sunIntensity: number
  skyIntensity: number
  shadowOpacity: number
}

// How strong the lights of the day and of the evening are; their colours are
// theme tokens.
export const VILLAGE_LIGHT: Record<ThemeMode, Light> = {
  light: {sunIntensity: 2.5, skyIntensity: 1.7, shadowOpacity: 0.17},
  dark: {sunIntensity: 1.25, skyIntensity: 1.5, shadowOpacity: 0.45}
}
