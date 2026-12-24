import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import type { PageEntry } from '../../types/pdf'
import { applyMerge } from './mergeLogic'

const entry = (id: string): PageEntry => ({
  id, sourceFileId: id, sourceFileName: `${id}.pdf`, sourcePageIndex: 0,
  baseRotation: 0, rotation: 0, selected: false, thumbnailUrl: '',
})

async function pdf(isProtected = false): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create()
  doc.addPage()
  if (isProtected) doc.context.trailerInfo.Encrypt = doc.context.register(doc.context.obj({ Filter: 'Standard' }))
  return (await doc.save({ useObjectStreams: false })).buffer as ArrayBuffer
}

describe('applyMerge', () => {
  it('nomme le fichier protégé qui empêche la fusion', async () => {
    const sources = new Map([['a', await pdf()], ['b', await pdf(true)]])
    await expect(applyMerge(sources, [entry('a'), entry('b')])).rejects.toThrow(/b\.pdf.*protégé/)
  })

  it('ignore un fichier dont toutes les pages ont été retirées', async () => {
    const sources = new Map([['a', await pdf()], ['b', await pdf(true)]])
    const merged = await PDFDocument.load(await applyMerge(sources, [entry('a')]))
    expect(merged.getPageCount()).toBe(1)
  })
})
