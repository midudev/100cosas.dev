import { Resvg } from "@resvg/resvg-js"

// Keep portraits centered without stretching non-square originals.
export async function avatar(source, size) {
  const image = new Bun.Image(source)
  const { width, height } = await image.metadata()
  if (width === height) return image.resize(size, size)

  const scale = size / Math.min(width, height)
  const uri = await image
    .resize(Math.round(width * scale), Math.round(height * scale))
    .png()
    .dataurl()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}">
    <image width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" xlink:href="${uri}"/>
  </svg>`
  return new Bun.Image(new Resvg(svg).render().asPng())
}
