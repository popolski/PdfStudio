import { describe, expect, it } from 'vitest'
import { PDFDocument, degrees } from 'pdf-lib'
import { getDocument, Util } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { applyPageNumbers, applyTextWatermark } from './textStamp'

async function blankPdf(rotation: number, crop = false): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([600, 800])
  page.setRotation(degrees(rotation))
  if (crop) page.setCropBox(100, 50, 300, 400)
  return (await doc.save()).buffer as ArrayBuffer
}

/** Position du texte telle qu'on la voit à l'écran, rotation de page comprise (origine en haut à gauche). */
async function visibleText(bytes: Uint8Array) {
  const page = await (await getDocument({ data: bytes.slice() }).promise).getPage(1)
  const viewport = page.getViewport({ scale: 1 })
  const item = (await page.getTextContent()).items.find((i) => 'str' in i && i.str.trim() !== '')
  if (!item || !('str' in item)) throw new Error('Aucun texte trouvé')
  const [a, b, , , x, y] = Util.transform(viewport.transform, item.transform)
  const angle = Math.atan2(-b, a)
  return { x, y, width: item.width, angle, pageWidth: viewport.width, pageHeight: viewport.height }
}

const cases = [
  { rotation: 0, crop: false },
  { rotation: 90, crop: false },
  { rotation: 180, crop: false },
  { rotation: 270, crop: false },
  { rotation: 0, crop: true },
  { rotation: 90, crop: true },
]

describe('applyTextWatermark', () => {
  it.each(cases)('centre le texte incliné (page pivotée de $rotation°, recadrée : $crop)', async ({ rotation, crop }) => {
    const options = { text: 'CONFIDENTIEL', opacity: 0.3, rotationDeg: 45, fontSize: 24 }
    const text = await visibleText(await applyTextWatermark(await blankPdf(rotation, crop), options))

    expect((text.angle * 180) / Math.PI).toBeCloseTo(45, 1)
    // Milieu de la ligne de base : le centre visuel du mot est une demi-hauteur de capitale plus haut.
    const middleX = text.x + (text.width / 2) * Math.cos(text.angle)
    const middleY = text.y - (text.width / 2) * Math.sin(text.angle)
    expect(Math.hypot(middleX - text.pageWidth / 2, middleY - text.pageHeight / 2)).toBeLessThan(options.fontSize / 2)
  })

  it('nomme les caractères que la police ne sait pas écrire', async () => {
    const options = { text: 'A → B ✅', opacity: 0.3, rotationDeg: 45, fontSize: 24 }
    await expect(applyTextWatermark(await blankPdf(0), options)).rejects.toThrow(/ne peut pas contenir.*→ ✅/)
  })
})

describe('applyPageNumbers', () => {
  it.each(cases)('écrit à l’endroit en bas à droite (page pivotée de $rotation°, recadrée : $crop)', async ({ rotation, crop }) => {
    const bytes = await applyPageNumbers(await blankPdf(rotation, crop), { position: 'bottom-right', startAt: 1, fontSize: 12 })
    const text = await visibleText(bytes)

    expect(text.angle).toBeCloseTo(0, 3)
    expect(text.y).toBeCloseTo(text.pageHeight - 24, 1)
    expect(text.x + text.width).toBeCloseTo(text.pageWidth - 24, 0)
  })
})
