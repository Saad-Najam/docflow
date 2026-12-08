/**
 * Convert uploaded file contents into TipTap (ProseMirror) JSON documents.
 * Structure is preserved where the source has it: markdown headings, lists,
 * blockquotes, bold/italic/code, and .docx headings/lists/bold/italic.
 */
export type TextNode = { type: 'text'; text: string; marks?: { type: string }[] }
export type DocNode = {
  type: string
  attrs?: Record<string, unknown>
  content?: Array<DocNode | TextNode>
}
export type Doc = { type: 'doc'; content: DocNode[] }

const emptyDoc = (): Doc => ({ type: 'doc', content: [{ type: 'paragraph' }] })

const paragraph = (text: string): DocNode =>
  text ? { type: 'paragraph', content: parseInline(text) } : { type: 'paragraph' }

/** Inline markdown: **bold**, *italic* / _italic_, `code`. */
export function parseInline(text: string): TextNode[] {
  const nodes: TextNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g
  let last = 0
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0
    if (idx > last) nodes.push({ type: 'text', text: text.slice(last, idx) })
    const tok = m[0]
    if (tok.startsWith('**')) nodes.push({ type: 'text', text: tok.slice(2, -2), marks: [{ type: 'bold' }] })
    else if (tok.startsWith('`')) nodes.push({ type: 'text', text: tok.slice(1, -1), marks: [{ type: 'code' }] })
    else nodes.push({ type: 'text', text: tok.slice(1, -1), marks: [{ type: 'italic' }] })
    last = idx + tok.length
  }
  if (last < text.length) nodes.push({ type: 'text', text: text.slice(last) })
  return nodes
}

/** Plain text: one paragraph per non-empty line. */
export function textToDoc(text: string): Doc {
  const content = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => ({ type: 'paragraph', content: [{ type: 'text', text: l } as TextNode] }))
  return content.length ? { type: 'doc', content } : emptyDoc()
}

/** Markdown subset: headings, bullet and numbered lists, blockquotes, inline marks. */
export function markdownToDoc(md: string): Doc {
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  const out: DocNode[] = []
  let list: { type: 'bulletList' | 'orderedList'; items: DocNode[] } | null = null
  let para: string[] = []

  const flushPara = () => {
    if (para.length) out.push(paragraph(para.join(' ')))
    para = []
  }
  const flushList = () => {
    if (list) out.push({ type: list.type, content: list.items })
    list = null
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      flushPara()
      flushList()
      continue
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line)
    const ordered = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    const quote = /^>\s?(.*)$/.exec(line)
    if (heading) {
      flushPara()
      flushList()
      out.push({
        type: 'heading',
        attrs: { level: Math.min(heading[1].length, 3) },
        content: parseInline(heading[2].trim()),
      })
    } else if (bullet || ordered) {
      flushPara()
      const type = bullet ? 'bulletList' : 'orderedList'
      if (list && list.type !== type) flushList()
      if (!list) list = { type, items: [] }
      list.items.push({
        type: 'listItem',
        content: [paragraph((bullet ?? ordered)![1].trim())],
      })
    } else if (quote) {
      flushPara()
      flushList()
      out.push({ type: 'blockquote', content: [paragraph(quote[1])] })
    } else {
      flushList()
      para.push(line.trim())
    }
  }
  flushPara()
  flushList()
  return out.length ? { type: 'doc', content: out } : emptyDoc()
}
