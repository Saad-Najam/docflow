import { markdownToDoc, parseInline, textToDoc } from '@/lib/import'

describe('textToDoc', () => {
  test('one paragraph per non-empty line, handles CRLF', () => {
    const doc = textToDoc('one\r\n\r\ntwo')
    expect(doc.content.map((n) => n.type)).toEqual(['paragraph', 'paragraph'])
    expect(doc.content[1].content?.[0]).toEqual({ type: 'text', text: 'two' })
  })
  test('empty input still yields an editable document', () => {
    expect(textToDoc('  \n ').content).toEqual([{ type: 'paragraph' }])
  })
})

describe('markdownToDoc', () => {
  const md = [
    '# Title',
    '',
    'Some **bold** and *italic* text.',
    '',
    '## Goals',
    '- first',
    '- second',
    '',
    '1. step one',
    '2. step two',
    '',
    '> a quote',
  ].join('\n')
  const doc = markdownToDoc(md)

  test('preserves block structure', () => {
    expect(doc.content.map((n) => n.type)).toEqual([
      'heading', 'paragraph', 'heading', 'bulletList', 'orderedList', 'blockquote',
    ])
    expect(doc.content[0].attrs).toEqual({ level: 1 })
    expect(doc.content[2].attrs).toEqual({ level: 2 })
  })
  test('lists contain list items with paragraphs', () => {
    const list = doc.content[3]
    expect(list.content).toHaveLength(2)
    expect(list.content?.[0]).toMatchObject({ type: 'listItem', content: [{ type: 'paragraph' }] })
  })
  test('inline marks become TipTap marks', () => {
    expect(parseInline('a **b** c')).toEqual([
      { type: 'text', text: 'a ' },
      { type: 'text', text: 'b', marks: [{ type: 'bold' }] },
      { type: 'text', text: ' c' },
    ])
  })
  test('deep headings clamp to the editor max of H3', () => {
    expect(markdownToDoc('###### deep').content[0].attrs).toEqual({ level: 3 })
  })
  test('empty markdown still yields an editable document', () => {
    expect(markdownToDoc('').content).toEqual([{ type: 'paragraph' }])
  })
})
