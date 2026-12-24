import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import type { PageEntry } from '../../types/pdf'
import { loadPdfDocument } from './pdfjs'

async function renderToDataUrl(page: PDFPageProxy, scale: number, rotation = page.rotate): Promise<string> {
  const viewport = page.getViewport({ scale, rotation })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Impossible de créer le contexte canvas')

  await page.render({ canvas, canvasContext: context, viewport }).promise
  return canvas.toDataURL('image/png')
}

export async function renderPageThumbnail(pdf: PDFDocumentProxy, pageNumber: number, scale = 0.5): Promise<string> {
  return renderToDataUrl(await pdf.getPage(pageNumber), scale)
}

const PREVIEW_LONGEST_SIDE = 1600

/** Rend une page en grand, rotation choisie par l'utilisateur comprise. */
export async function renderPagePreview(bytes: ArrayBuffer, entry: PageEntry): Promise<string> {
  const pdf = await loadPdfDocument(bytes)
  try {
    const page = await pdf.getPage(entry.sourcePageIndex + 1)
    const { width, height } = page.getViewport({ scale: 1 })
    return await renderToDataUrl(page, PREVIEW_LONGEST_SIDE / Math.max(width, height), (page.rotate + entry.rotation) % 360)
  } finally {
    await pdf.loadingTask.destroy()
  }
}
