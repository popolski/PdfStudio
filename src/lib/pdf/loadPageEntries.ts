import { loadPdfDocument } from './pdfjs'
import { renderPageThumbnail } from './thumbnail'
import type { LoadedFile, PageEntry } from '../../types/pdf'

export async function loadPageEntries(file: LoadedFile, onProgress: (detail: string) => void): Promise<PageEntry[]> {
  const pdf = await loadPdfDocument(file.bytes)
  try {
    const entries: PageEntry[] = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      onProgress(`${file.name} : page ${pageNumber} sur ${pdf.numPages}`)
      const page = await pdf.getPage(pageNumber)
      const thumbnailUrl = await renderPageThumbnail(pdf, pageNumber)
      entries.push({
        id: `${file.id}-${pageNumber}`,
        sourceFileId: file.id,
        sourceFileName: file.name,
        sourcePageIndex: pageNumber - 1,
        baseRotation: page.rotate,
        rotation: 0,
        selected: false,
        thumbnailUrl,
      })
    }

    return entries
  } finally {
    // Chaque document ouvert garde un worker en mémoire tant qu'on ne le ferme pas.
    await pdf.loadingTask.destroy()
  }
}
