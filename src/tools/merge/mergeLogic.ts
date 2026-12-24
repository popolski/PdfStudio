import { PDFDocument, degrees } from 'pdf-lib'
import type { PageEntry } from '../../types/pdf'
import { UserError, toUserMessage } from '../../lib/pdf/userError'

export async function applyMerge(
  sources: Map<string, ArrayBuffer>,
  pages: PageEntry[],
): Promise<Uint8Array> {
  const sourceDocs = new Map<string, PDFDocument>()
  // On part des pages gardées : un fichier dont toutes les pages ont été retirées ne doit pas bloquer la fusion.
  for (const { sourceFileId, sourceFileName } of pages) {
    const bytes = sources.get(sourceFileId)
    if (!bytes || sourceDocs.has(sourceFileId)) continue
    try {
      sourceDocs.set(sourceFileId, await PDFDocument.load(bytes))
    } catch (err) {
      throw new UserError(`« ${sourceFileName} » : ${toUserMessage(err, 'Ce fichier est abîmé ou illisible.')}`)
    }
  }

  const outputDoc = await PDFDocument.create()

  for (const entry of pages) {
    const sourceDoc = sourceDocs.get(entry.sourceFileId)
    if (!sourceDoc) continue
    const [copiedPage] = await outputDoc.copyPages(sourceDoc, [entry.sourcePageIndex])
    copiedPage.setRotation(degrees((entry.baseRotation + entry.rotation) % 360))
    outputDoc.addPage(copiedPage)
  }

  return outputDoc.save({ useObjectStreams: true })
}
