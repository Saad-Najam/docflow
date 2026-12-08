import { baseExtensions } from '@/lib/editorExtensions'
import type { Doc } from '@/lib/import'

/** .docx -> HTML (mammoth keeps headings, lists, bold/italic) -> TipTap JSON. */
export async function docxToDoc(buffer: Buffer): Promise<Doc> {
  // Loaded lazily: only .docx uploads pay for (and depend on) the server-side DOM.
  const [mammoth, { generateJSON }] = await Promise.all([
    import('mammoth'),
    import('@tiptap/html/server'),
  ])
  const { value: html } = await mammoth.convertToHtml({ buffer })
  const json = generateJSON(html || '<p></p>', baseExtensions) as Doc
  return json.content?.length ? json : { type: 'doc', content: [{ type: 'paragraph' }] }
}
