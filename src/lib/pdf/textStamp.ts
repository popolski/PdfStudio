import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { UserError } from './userError'

export interface WatermarkOptions {
  text: string
  opacity: number
  rotationDeg: number
  fontSize: number
}

/**
 * Décrit la page telle qu'elle est affichée. pdf-lib dessine dans le repère d'origine, qui ignore
 * la rotation et le recadrage : sans conversion, le texte sort de travers ou hors de la zone visible.
 */
function visibleFrame(page: PDFPage) {
  const box = page.getCropBox()
  const rotation = ((page.getRotation().angle % 360) + 360) % 360
  const isSideways = rotation % 180 !== 0

  function toPage(x: number, y: number): { x: number; y: number } {
    if (rotation === 90) return { x: box.x + box.width - y, y: box.y + x }
    if (rotation === 180) return { x: box.x + box.width - x, y: box.y + box.height - y }
    if (rotation === 270) return { x: box.x + y, y: box.y + box.height - x }
    return { x: box.x + x, y: box.y + y }
  }

  return {
    width: isSideways ? box.height : box.width,
    height: isSideways ? box.width : box.height,
    rotation,
    toPage,
  }
}

function assertWritable(font: PDFFont, text: string) {
  const supported = new Set(font.getCharacterSet())
  const unsupported = [...new Set(text)].filter((char) => !supported.has(char.codePointAt(0)!))
  if (unsupported.length > 0) {
    throw new UserError(`Le filigrane ne peut pas contenir : ${unsupported.join(' ')}`)
  }
}

export async function applyTextWatermark(sourceBytes: ArrayBuffer, options: WatermarkOptions): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(sourceBytes)
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  assertWritable(font, options.text)

  // Le texte pivote autour de son point de départ : on recule de la moitié du mot, dans son inclinaison, pour le centrer.
  const angle = (options.rotationDeg * Math.PI) / 180
  const halfWidth = font.widthOfTextAtSize(options.text, options.fontSize) / 2
  const halfHeight = font.heightAtSize(options.fontSize, { descender: false }) / 2
  const offsetX = halfWidth * Math.cos(angle) - halfHeight * Math.sin(angle)
  const offsetY = halfWidth * Math.sin(angle) + halfHeight * Math.cos(angle)

  for (const page of pdfDoc.getPages()) {
    const frame = visibleFrame(page)
    page.drawText(options.text, {
      ...frame.toPage(frame.width / 2 - offsetX, frame.height / 2 - offsetY),
      size: options.fontSize,
      font,
      color: rgb(0.5, 0.5, 0.5),
      opacity: options.opacity,
      rotate: degrees(options.rotationDeg + frame.rotation),
    })
  }

  return pdfDoc.save({ useObjectStreams: true })
}

export type PageNumberPosition = 'bottom-left' | 'bottom-center' | 'bottom-right'

export interface PageNumberOptions {
  position: PageNumberPosition
  startAt: number
  fontSize: number
}

export async function applyPageNumbers(sourceBytes: ArrayBuffer, options: PageNumberOptions): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(sourceBytes)
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const pages = pdfDoc.getPages()

  pages.forEach((page, index) => {
    const label = `${index + options.startAt} / ${pages.length + options.startAt - 1}`
    const frame = visibleFrame(page)
    const textWidth = font.widthOfTextAtSize(label, options.fontSize)
    const margin = 24
    let x = frame.width / 2 - textWidth / 2
    if (options.position === 'bottom-left') x = margin
    if (options.position === 'bottom-right') x = frame.width - textWidth - margin

    page.drawText(label, {
      ...frame.toPage(x, margin),
      size: options.fontSize,
      font,
      color: rgb(0.2, 0.2, 0.2),
      rotate: degrees(frame.rotation),
    })
  })

  return pdfDoc.save({ useObjectStreams: true })
}
