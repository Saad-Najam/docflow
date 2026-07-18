'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import TextStyle from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import { useEffect, useCallback } from 'react'
import { EditorToolbar } from './EditorToolbar'

interface TipTapEditorProps {
  content: string
  editable: boolean
  onUpdate: (content: string) => void
  onStatusChange: (status: 'saved' | 'saving' | 'unsaved') => void
}

export function TipTapEditor({ content, editable, onUpdate, onStatusChange }: TipTapEditorProps) {
  const parseContent = (raw: string) => {
    try {
      const parsed = JSON.parse(raw)
      return parsed
    } catch {
      return raw || ''
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder: 'Start typing your document...',
      }),
      TextStyle,
      Color,
    ],
    content: parseContent(content),
    editable,
    onUpdate: ({ editor }) => {
      onStatusChange('saving')
      const json = JSON.stringify(editor.getJSON())
      onUpdate(json)
    },
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none',
        spellcheck: 'true',
      },
    },
  })

  // Update editable state when permission changes
  useEffect(() => {
    if (editor) {
      editor.setEditable(editable)
    }
  }, [editor, editable])

  if (!editor) {
    return (
      <div className="animate-pulse">
        <div className="h-8 rounded mb-2" style={{ background: 'var(--surface0)' }} />
        <div className="h-4 rounded mb-2 w-3/4" style={{ background: 'var(--surface0)' }} />
        <div className="h-4 rounded mb-2" style={{ background: 'var(--surface0)' }} />
        <div className="h-4 rounded mb-2 w-1/2" style={{ background: 'var(--surface0)' }} />
      </div>
    )
  }

  return (
    <div className="animate-fade-in">
      {editable && <EditorToolbar editor={editor} />}
      <div
        className={`min-h-screen rounded-b-2xl ${editable ? 'rounded-t-none' : 'rounded-2xl'}`}
        style={{
          background: 'var(--mantle)',
          border: '1px solid var(--surface0)',
          borderTop: editable ? 'none' : '1px solid var(--surface0)',
          padding: '2rem',
        }}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
