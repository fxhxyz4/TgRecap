const W = 128
const H = 64

export type HeatField = (u: number, v: number) => string

export const loadHeat = async (): Promise<HeatField> => {
  const image = new Image()
  image.src = "/heat.webp"
  await image.decode()

  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H

  const context = canvas.getContext("2d", { willReadFrequently: true })!
  context.drawImage(image, 0, 0, W, H)

  const { data } = context.getImageData(0, 0, W, H)

  const mirror = (value: number, size: number) => {
    const at = Math.abs(((value % 2) + 2) % 2)
    return Math.min(Math.floor((at > 1 ? 2 - at : at) * size), size - 1)
  }

  return (u, v) => {
    const i = (mirror(v, H) * W + mirror(u, W)) * 4
    return `rgb(${data[i]} ${data[i + 1]} ${data[i + 2]})`
  }
}
