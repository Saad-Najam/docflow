import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'

/**
 * The editor schema. Shared by the browser editor and the server-side .docx
 * importer so imported HTML maps onto exactly the nodes/marks the editor supports.
 * (StarterKit v3 already bundles Underline.)
 */
export const baseExtensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TextStyle,
  Color,
]
