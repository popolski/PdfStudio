import { expect, it } from 'vitest'
import { PDFDocument, PDFName } from 'pdf-lib'
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { getImageObject } from './pdfToWordLogic'

it('retrouve une image partagée par plusieurs pages', async () => {
  const doc = await PDFDocument.create()
  const image = doc.context.register(
    doc.context.stream(new Uint8Array(90000).fill(120), {
      Type: 'XObject', Subtype: 'Image', Width: 300, Height: 300, BitsPerComponent: 8, ColorSpace: 'DeviceGray',
    }),
  )
  for (let i = 0; i < 3; i++) {
    const page = doc.addPage()
    page.node.setXObject(PDFName.of('Logo'), image)
    page.node.set(PDFName.of('Contents'), doc.context.register(doc.context.stream('q 150 0 0 150 50 600 cm /Logo Do Q')))
  }

  const pdf = await getDocument({ data: await doc.save() }).promise
  for (let pageNumber = 1; pageNumber <= 3; pageNumber++) {
    const page = await pdf.getPage(pageNumber)
    const ops = await page.getOperatorList()
    const objId = ops.argsArray[ops.fnArray.indexOf(OPS.paintImageXObject)][0] as string
    expect(await getImageObject(page, objId)).toMatchObject({ width: 300, height: 300 })
  }
}, 5000)
