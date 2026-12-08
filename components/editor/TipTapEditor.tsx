'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import Placeholder from '@tiptap/extension-placeholder'
import { baseExtensions } from '@/lib/editorExtensions'
import { useEffect } from 'react'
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
    immediatelyRender: false, // avoid SSR hydration mismatch in Next.js
    shouldRerenderOnTransaction: true, // keep toolbar active-states in sync
    extensions: [
      ...baseExtensions,
      Placeholder.configure({ placeholder: 'Start typing your document...' }),
    ],
    content: parseContent(content),
    editable,
    onUpdate: ({ editor }) => {
      if (!editor.isEditable) return // viewers never trigger saves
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
      editor.setEditable(editable, false) // false: don't emit an update (would trigger a save)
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
