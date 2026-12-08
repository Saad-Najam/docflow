'use client'

import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { UploadModal } from '@/components/UploadModal'

interface Document {
  id: string
  title: string
  content: string
  ownerId: string
  createdAt: string
  updatedAt: string
  owner: { id: string; name: string; email: string }
  shares: Array<{ id: string; permission: string; user: { id: string; name: string; email: string } }>
  permission?: string
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [ownedDocs, setOwnedDocs] = useState<Document[]>([])
  const [sharedDocs, setSharedDocs] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'owned' | 'shared'>('owned')
  const [showUpload, setShowUpload] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch('/api/documents')
      if (res.ok) {
        const data = await res.json()
        setOwnedDocs(data.owned)
        setSharedDocs(data.shared)
      }
    } catch {
      toast.error('Failed to load documents')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchDocuments()
    }
  }, [status, fetchDocuments])

  const createDocument = async () => {
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Untitled Document' }),
      })
      if (res.ok) {
        const doc = await res.json()
        router.push(`/documents/${doc.id}`)
      }
    } catch {
      toast.error('Failed to create document')
    }
  }

  const deleteDocument = async (id: string) => {
    if (!confirm('Are you sure you want to delete this document? This cannot be undone.')) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setOwnedDocs((prev) => prev.filter((d) => d.id !== id))
        toast.success('Document deleted')
      } else {
        toast.error('Failed to delete document')
      }
    } catch {
      toast.error('Failed to delete document')
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const mins = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  const filterDocs = (docs: Document[]) =>
    docs.filter(
      (d) =>
        d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.owner.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: 'var(--lavender)', borderTopColor: 'transparent' }}
          />
          <p style={{ color: 'var(--subtext0)' }}>Loading your documents...</p>
        </div>
      </div>
    )
  }

  const displayedDocs = filterDocs(activeTab === 'owned' ? ownedDocs : sharedDocs)

  return (
    <div className="min-h-screen" style={{ background: 'var(--base)' }}>
      {/* Navbar */}
      <nav
        className="sticky top-0 z-40 glass border-b"
        style={{ borderColor: 'var(--surface0)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div
                className="flex items-center justify-center w-8 h-8 rounded-xl"
                style={{ background: 'linear-gradient(135deg, var(--lavender), var(--blue))' }}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" style={{ color: '#1e1e2e' }}>
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <span className="text-lg font-bold gradient-text">AjaiaDoc</span>
            </div>

            <div className="flex items-center gap-3">
              <div
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm"
                style={{ background: 'var(--surface0)', color: 'var(--subtext1)' }}
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{ background: 'var(--lavender)', color: 'var(--base)' }}
                >
                  {session?.user?.name?.[0]?.toUpperCase()}
                </div>
                <span>{session?.user?.name}</span>
              </div>
              <button
                id="sign-out-btn"
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="btn-secondary text-xs px-3 py-1.5"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>
              My Workspace
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--subtext0)' }}>
              {ownedDocs.length} owned · {sharedDocs.length} shared with you
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="upload-file-btn"
              onClick={() => setShowUpload(true)}
              className="btn-secondary"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Upload File
            </button>
            <button
              id="create-doc-btn"
              onClick={createDocument}
              className="btn-primary"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Document
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            style={{ color: 'var(--overlay0)' }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            id="search-docs"
            type="text"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field"
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>

        {/* Tabs */}
        <div
          className="flex items-center gap-1 p-1 rounded-xl mb-6 w-fit"
          style={{ background: 'var(--mantle)', border: '1px solid var(--surface0)' }}
        >
          {(['owned', 'shared'] as const).map((tab) => (
            <button
              key={tab}
              id={`tab-${tab}`}
              onClick={() => setActiveTab(tab)}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
              style={{
                background: activeTab === tab ? 'var(--surface0)' : 'transparent',
                color: activeTab === tab ? 'var(--text)' : 'var(--subtext1)',
              }}
            >
              {tab === 'owned' ? (
                <span className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  My Documents
                  <span
                    className="text-xs px-1.5 py-0.5 rounded-full"
                    style={{ background: 'var(--surface1)', color: 'var(--subtext0)' }}
                  >
                    {ownedDocs.length}
                  </span>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  Shared with me
                  <span
                    className="text-xs px-1.5 py-0.5 rounded-full"
                    style={{ background: 'var(--surface1)', color: 'var(--subtext0)' }}
                  >
                    {sharedDocs.length}
                  </span>
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Document Grid */}
        {displayedDocs.length === 0 ? (
          <div className="text-center py-16">
            <div
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
              style={{ background: 'var(--surface0)' }}
            >
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: 'var(--overlay0)' }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="font-medium" style={{ color: 'var(--subtext1)' }}>
              {activeTab === 'owned' ? 'No documents yet' : 'No shared documents'}
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--overlay0)' }}>
              {activeTab === 'owned'
                ? 'Create your first document to get started'
                : 'Documents shared with you will appear here'}
            </p>
            {activeTab === 'owned' && (
              <button onClick={createDocument} className="btn-primary mt-4">
                Create Document
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayedDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                isOwned={activeTab === 'owned'}
                onDelete={deleteDocument}
                deletingId={deletingId}
                formatDate={formatDate}
                onOpen={(id) => router.push(`/documents/${id}`)}
              />
            ))}
          </div>
        )}
      </div>

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onSuccess={(doc) => {
            toast.success(`"${doc.title}" imported successfully!`)
            setShowUpload(false)
            router.push(`/documents/${doc.id}`)
          }}
        />
      )}
    </div>
  )
}

function DocumentCard({
  doc,
  isOwned,
  onDelete,
  deletingId,
  formatDate,
  onOpen,
}: {
  doc: Document
  isOwned: boolean
  onDelete: (id: string) => void
  deletingId: string | null
  formatDate: (d: string) => string
  onOpen: (id: string) => void
}) {
  const shareCount = doc.shares?.length || 0

  return (
    <div
      className="card group cursor-pointer relative overflow-hidden"
      onClick={() => onOpen(doc.id)}
      id={`doc-card-${doc.id}`}
    >
      {/* Color accent */}
      <div
        className="absolute top-0 left-0 right-0 h-0.5"
        style={{
          background: isOwned
            ? 'linear-gradient(90deg, var(--lavender), var(--blue))'
            : 'linear-gradient(90deg, var(--mauve), var(--pink))',
        }}
      />

      <div className="p-5">
        {/* Document icon */}
        <div className="flex items-start justify-between mb-4">
          <div
            className="flex items-center justify-center w-10 h-10 rounded-xl"
            style={{ background: 'var(--surface0)' }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: 'var(--lavender)' }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>

          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {isOwned && (
              <button
                id={`delete-doc-${doc.id}`}
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(doc.id)
                }}
                disabled={deletingId === doc.id}
                className="w-7 h-7 flex items-center justify-center rounded-lg transition-all"
                style={{ color: 'var(--overlay1)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(243,139,168,0.15)'
                  e.currentTarget.style.color = 'var(--red)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                  e.currentTarget.style.color = 'var(--overlay1)'
                }}
                title="Delete document"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Title */}
        <h3
          className="font-semibold text-sm leading-snug mb-3 line-clamp-2"
          style={{ color: 'var(--text)' }}
        >
          {doc.title}
        </h3>

        {/* Meta */}
        <div className="flex items-center justify-between">
          <span className="text-xs" style={{ color: 'var(--overlay0)' }}>
            {formatDate(doc.updatedAt)}
          </span>
          <div className="flex items-center gap-1.5">
            {isOwned ? (
              <>
                <span className="badge badge-owner">Owner</span>
                {shareCount > 0 && (
                  <span className="text-xs" style={{ color: 'var(--overlay1)' }}>
                    {shareCount} shared
                  </span>
                )}
              </>
            ) : (
              <span className={`badge ${doc.permission === 'edit' ? 'badge-edit' : 'badge-view'}`}>
                {doc.permission === 'edit' ? 'Can edit' : 'View only'}
              </span>
            )}
          </div>
        </div>

        {!isOwned && (
          <p className="text-xs mt-2" style={{ color: 'var(--overlay0)' }}>
            by {doc.owner.name}
          </p>
        )}
      </div>
    </div>
  )
}
