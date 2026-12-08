'use client'

import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { useState, useEffect, useCallback, useRef } from 'react'
import toast from 'react-hot-toast'
import { TipTapEditor } from '@/components/editor/TipTapEditor'
import { ShareModal } from '@/components/ShareModal'
import Link from 'next/link'

interface Document {
  id: string
  title: string
  content: string
  ownerId: string
  permission: string
  owner: { id: string; name: string; email: string }
  shares: Array<{ id: string; permission: string; user: { id: string; name: string; email: string } }>
  updatedAt: string
}

type SaveStatus = 'saved' | 'saving' | 'unsaved'

export default function DocumentPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const docId = params.id as string

  const [document, setDocument] = useState<Document | null>(null)
  const [loading, setLoading] = useState(true)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const [showShareModal, setShowShareModal] = useState(false)

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchDocument()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, docId])

  const fetchDocument = async () => {
    try {
      const res = await fetch(`/api/documents/${docId}`)
      if (res.ok) {
        const data = await res.json()
        setDocument(data)
        setTitleDraft(data.title)
      } else if (res.status === 404) {
        toast.error('Document not found')
        router.push('/dashboard')
      }
    } catch {
      toast.error('Failed to load document')
    } finally {
      setLoading(false)
    }
  }

  const pendingContentRef = useRef<string | null>(null)

  const sendContent = useCallback(
    async (content: string, keepalive = false) => {
      try {
        const res = await fetch(`/api/documents/${docId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
          keepalive,
        })
        if (res.ok) {
          // Only mark saved if nothing newer was typed while the request was in flight.
          if (pendingContentRef.current === content) {
            pendingContentRef.current = null
            setSaveStatus('saved')
          }
        } else {
          const data = await res.json().catch(() => ({}))
          toast.error(data.error || 'Could not save changes')
          setSaveStatus('unsaved')
        }
      } catch {
        setSaveStatus('unsaved')
      }
    },
    [docId]
  )

  const saveContent = useCallback(
    (content: string) => {
      if (!document || document.permission === 'view') return
      pendingContentRef.current = content
      setSaveStatus('saving')
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = setTimeout(() => sendContent(content), 1500)
    },
    [document, sendContent]
  )

  // Don't lose the last edits if the user closes the tab or navigates away
  // inside the debounce window.
  useEffect(() => {
    const flush = () => {
      if (pendingContentRef.current !== null) {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
        void sendContent(pendingContentRef.current, true)
      }
    }
    window.addEventListener('beforeunload', flush)
    return () => {
      window.removeEventListener('beforeunload', flush)
      flush()
    }
  }, [sendContent])

  const saveTitle = async () => {
    if (!document || titleDraft === document.title) {
      setIsEditingTitle(false)
      return
    }
    if (!titleDraft.trim()) {
      setTitleDraft(document.title)
      setIsEditingTitle(false)
      return
    }

    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: titleDraft.trim() }),
      })
      if (res.ok) {
        setDocument((prev) => prev ? { ...prev, title: titleDraft.trim() } : null)
        toast.success('Title updated')
      } else {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to update title')
        setTitleDraft(document.title)
      }
    } catch {
      toast.error('Failed to update title')
    }
    setIsEditingTitle(false)
  }

  const canEdit = document?.permission !== 'view'
  const isOwner = document?.ownerId === session?.user?.id

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: 'var(--lavender)', borderTopColor: 'transparent' }}
          />
          <p style={{ color: 'var(--subtext0)' }}>Loading document...</p>
        </div>
      </div>
    )
  }

  if (!document) return null

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--base)' }}>
      {/* Editor Navbar */}
      <nav
        className="sticky top-0 z-40 glass border-b"
        style={{ borderColor: 'var(--surface0)' }}
      >
        <div className="flex items-center px-4 h-14 gap-3">
          {/* Back button */}
          <Link
            href="/dashboard"
            id="back-to-dashboard"
            className="flex items-center justify-center w-8 h-8 rounded-lg transition-all"
            style={{ color: 'var(--subtext1)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--surface0)'
              e.currentTarget.style.color = 'var(--text)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'var(--subtext1)'
            }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>

          {/* Logo */}
          <div
            className="flex items-center justify-center w-7 h-7 rounded-lg"
            style={{ background: 'linear-gradient(135deg, var(--lavender), var(--blue))' }}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" style={{ color: '#1e1e2e' }}>
              <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>

          {/* Title editor */}
          <div className="flex-1 flex items-center min-w-0">
            {isEditingTitle && canEdit ? (
              <input
                ref={titleInputRef}
                id="doc-title-input"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveTitle()
                  if (e.key === 'Escape') {
                    setTitleDraft(document.title)
                    setIsEditingTitle(false)
                  }
                }}
                className="text-sm font-semibold bg-transparent border-b outline-none px-1 min-w-0 max-w-xs"
                style={{ color: 'var(--text)', borderColor: 'var(--lavender)' }}
                autoFocus
              />
            ) : (
              <button
                id="doc-title-display"
                onClick={() => canEdit && setIsEditingTitle(true)}
                className="text-sm font-semibold truncate max-w-xs text-left transition-all px-1 py-0.5 rounded"
                style={{
                  color: 'var(--text)',
                  cursor: canEdit ? 'text' : 'default',
                }}
                onMouseEnter={(e) => {
                  if (canEdit) e.currentTarget.style.background = 'var(--surface0)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                }}
                title={canEdit ? 'Click to rename' : document.title}
              >
                {document.title}
              </button>
            )}
          </div>

          {/* Save status */}
          <div className={`save-indicator ${saveStatus}`}>
            {saveStatus === 'saving' && (
              <>
                <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving...
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Saved
              </>
            )}
            {saveStatus === 'unsaved' && (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Unsaved
              </>
            )}
          </div>

          {/* Permission badge */}
          {!canEdit && (
            <span className="badge badge-view hidden sm:inline-flex">View only</span>
          )}

          {/* Share button - owners only */}
          {isOwner && (
            <button
              id="share-doc-btn"
              onClick={() => setShowShareModal(true)}
              className="btn-primary text-xs px-3 py-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              Share
            </button>
          )}
        </div>
      </nav>

      {/* Editor Area */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8">
          <TipTapEditor
            content={document.content}
            editable={canEdit}
            onUpdate={saveContent}
            onStatusChange={setSaveStatus}
          />
        </div>
      </main>

      {showShareModal && (
        <ShareModal
          documentId={docId}
          documentTitle={document.title}
          shares={document.shares}
          onClose={() => setShowShareModal(false)}
          onUpdate={(shares) => setDocument((prev) => prev ? { ...prev, shares } : null)}
        />
      )}
    </div>
  )
}
