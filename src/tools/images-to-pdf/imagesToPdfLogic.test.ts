import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { buildPdfFromImages } from './imagesToPdfLogic'

/** En-tête JPEG minimal (EXIF + dimensions 40 x 30) : pdf-lib ne lit rien de plus. */
function jpeg(orientation: number | null, littleEndian = false): ArrayBuffer {
  const u16 = (n: number) => (littleEndian ? [n & 255, n >> 8] : [n >> 8, n & 255])
  const u32 = (n: number) => (littleEndian ? [...u16(n), 0, 0] : [0, 0, ...u16(n)])
  const tiff = [
    ...(littleEndian ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8),
    ...u16(1), ...u16(0x0112), ...u16(3), ...u32(1), ...u16(orientation ?? 1), 0, 0, ...u32(0),
  ]
  const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff]
  const app1 = orientation === null ? [] : [0xff, 0xe1, 0, exif.length + 2, ...exif]
  const sof = [0xff, 0xc0, 0, 11, 8, 0, 30, 0, 40, 1, 1, 0x11, 0]
  return new Uint8Array([0xff, 0xd8, ...app1, ...sof, 0xff, 0xd9]).buffer
}

describe('buildPdfFromImages', () => {
  it.each([
    { orientation: null, littleEndian: false, angle: 0 },
    { orientation: 1, littleEndian: false, angle: 0 },
    { orientation: 3, littleEndian: false, angle: 180 },
    { orientation: 6, littleEndian: false, angle: 90 },
    { orientation: 6, littleEndian: true, angle: 90 },
    { orientation: 8, littleEndian: true, angle: 270 },
  ])('redresse une photo EXIF $orientation (petit-boutiste : $littleEndian)', async ({ orientation, littleEndian, angle }) => {
    const bytes = await buildPdfFromImages([{ bytes: jpeg(orientation, littleEndian), mimeType: 'image/jpeg' }])
    const page = (await PDFDocument.load(bytes)).getPage(0)
    expect(page.getRotation().angle).toBe(angle)
  })
})
