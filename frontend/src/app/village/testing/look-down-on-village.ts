import {PerspectiveCamera} from 'three'

export function lookDownOnVillage(): PerspectiveCamera {
  const camera = new PerspectiveCamera(32, 2, 0.1, 900)
  camera.position.set(0, 50, 40)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  return camera
}
