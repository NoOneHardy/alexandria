export function supportsWebGl(document: Document): boolean {
  const context = document.createElement('canvas').getContext('webgl2')
  // Browsers keep only a few contexts alive, and the scene needs one.
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  return context !== null
}
