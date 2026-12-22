import type {Page} from '@playwright/test'

interface WebGlResources {
  geometryBuffers: number
  materialPrograms: number
}

interface WebGlTrackingWindow {
  countWebGlResources?: () => WebGlResources
}

// Returns a function that counts what the page still holds. Only programs of the
// Village's material types count, because three.js keeps some of its own.
export async function trackWebGlResources(
  page: Page
): Promise<() => Promise<WebGlResources | undefined>> {
  await page.addInitScript(() => {
    const buffers = new Set<WebGLBuffer>()
    const programs = new Set<WebGLProgram>()
    const context = WebGL2RenderingContext.prototype
    // eslint-disable-next-line @typescript-eslint/unbound-method -- each wrapper calls the original with its own `this`
    const {createBuffer, deleteBuffer, linkProgram, deleteProgram} = context
    context.createBuffer = function () {
      const buffer = createBuffer.call(this)
      buffers.add(buffer)
      return buffer
    }
    context.deleteBuffer = function (buffer) {
      if (buffer !== null) buffers.delete(buffer)
      deleteBuffer.call(this, buffer)
    }
    context.linkProgram = function (program) {
      const paintsVillage = this.getAttachedShaders(program)?.some((shader) =>
        /SHADER_TYPE Mesh(Lambert|Standard)Material/.test(
          this.getShaderSource(shader) ?? ''
        )
      )
      if (paintsVillage === true) programs.add(program)
      linkProgram.call(this, program)
    }
    context.deleteProgram = function (program) {
      if (program !== null) programs.delete(program)
      deleteProgram.call(this, program)
    }
    ;(window as WebGlTrackingWindow).countWebGlResources = () => ({
      geometryBuffers: buffers.size,
      materialPrograms: programs.size
    })
  })
  return () =>
    page.evaluate(() => (window as WebGlTrackingWindow).countWebGlResources?.())
}
