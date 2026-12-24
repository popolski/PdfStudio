import { PDFDocument, degrees } from 'pdf-lib'

export interface OrderedImage {
  bytes: ArrayBuffer
  mimeType: string
}

/**
 * Rotation (sens horaire) à appliquer pour redresser une photo. Les téléphones enregistrent l'image
 * couchée et notent son orientation dans l'EXIF, que pdf-lib ignore.
 * ponytail: orientations en miroir (2, 4, 5, 7) laissées telles quelles, les appareils photo n'en produisent pas.
 */
function exifRotation(bytes: ArrayBuffer): number {
  const view = new DataView(bytes)
  let offset = 2
  while (offset + 4 <= view.byteLength && view.getUint8(offset) === 0xff) {
    const marker = view.getUint16(offset)
    const segmentEnd = offset + 2 + view.getUint16(offset + 2)
    if (marker === 0xffda || segmentEnd > view.byteLength) return 0

    // 0x45786966 = « Exif » : le segment APP1 peut aussi contenir du XMP.
    if (marker === 0xffe1 && segmentEnd >= offset + 18 && view.getUint32(offset + 4) === 0x45786966) {
      const tiff = offset + 10
      const littleEndian = view.getUint16(tiff) === 0x4949
      const directory = tiff + view.getUint32(tiff + 4, littleEndian)
      if (directory + 2 > segmentEnd) return 0
      const entryCount = view.getUint16(directory, littleEndian)
      for (let i = 0; i < entryCount; i++) {
        const entry = directory + 2 + i * 12
        if (entry + 12 > segmentEnd) return 0
        if (view.getUint16(entry, littleEndian) === 0x0112) {
          return { 3: 180, 6: 90, 8: 270 }[view.getUint16(entry + 8, littleEndian)] ?? 0
        }
      }
      return 0
    }
    offset = segmentEnd
  }
  return 0
}

export async function buildPdfFromImages(images: OrderedImage[]): Promise<Uint8Array> {
  const outputDoc = await PDFDocument.create()

  for (const { bytes, mimeType } of images) {
    const isPng = mimeType === 'image/png'
    const image = isPng ? await outputDoc.embedPng(bytes) : await outputDoc.embedJpg(bytes)
    const page = outputDoc.addPage([image.width, image.height])
    page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height })
    // Pivoter la page plutôt que l'image évite de recompresser la photo.
    if (!isPng) page.setRotation(degrees(exifRotation(bytes)))
  }

  return outputDoc.save({ useObjectStreams: true })
}
