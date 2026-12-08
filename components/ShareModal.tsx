'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'

interface ShareModalProps {
  documentId: string
  documentTitle: string
  shares: Array<{
    id: string
    permission: string
    user: { id: string; name: string; email: string }
  }>
  onClose: () => void
  onUpdate: (shares: ShareModalProps['shares']) => void
}

export function ShareModal({ documentId, documentTitle, shares, onClose, onUpdate }: ShareModalProps) {
  const [email, setEmail] = useState('')
  const [permission, setPermission] = useState<'view' | 'edit'>('view')
  const [loading, setLoading] = useState(false)
  const [currentShares, setCurrentShares] = useState(shares)
  const [revokingId, setRevokingId] = useState<string | null>(null)

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setLoading(true)
    try {
      const res = await fetch(`/api/documents/${documentId}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), permission }),
      })

      const data = await res.json()

      if (res.ok) {
        const exists = currentShares.find((s) => s.id === data.id)
        let updated: typeof currentShares
        if (exists) {
          updated = currentShares.map((s) => (s.id === data.id ? data : s))
        } else {
          updated = [...currentShares, data]
        }
        setCurrentShares(updated)
        onUpdate(updated)
        setEmail('')
        toast.success(`Shared with ${data.user.name}!`)
      } else {
        toast.error(data.error || 'Failed to share document')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setLoading(false)
    }
  }

  const revokeAccess = async (share: typeof currentShares[0]) => {
    setRevokingId(share.id)
    try {
      const res = await fetch(
        `/api/documents/${documentId}/share?userId=${share.user.id}`,
        { method: 'DELETE' }
      )
      if (res.ok) {
        const updated = currentShares.filter((s) => s.id !== share.id)
        setCurrentShares(updated)
        onUpdate(updated)
        toast.success(`Access revoked for ${share.user.name}`)
      } else {
        toast.error('Failed to revoke access')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setRevokingId(null)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
              Share document
            </h2>
            <p className="text-sm mt-0.5 truncate max-w-xs" style={{ color: 'var(--subtext0)' }}>
              {documentTitle}
            </p>
          </div>
          <button
            id="close-share-modal"
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 rounded-lg transition-all"
            style={{ color: 'var(--subtext1)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--surface0)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
            }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Share form */}
        <form onSubmit={handleShare} className="mb-6">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--subtext1)' }}>
            Share with (by email)
          </label>
          <div className="flex gap-2">
            <input
              id="share-email-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@company.com"
              className="input-field"
              style={{ flex: '1 1 0%', width: 'auto', minWidth: 0 }}
              required
            />
            <select
              id="share-permission-select"
              value={permission}
              onChange={(e) => setPermission(e.target.value as 'view' | 'edit')}
              className="input-field"
              style={{ flex: 'none', width: '7.5rem' }}
            >
              <option value="view">Can view</option>
              <option value="edit">Can edit</option>
            </select>
          </div>
          <button
            id="share-submit-btn"
            type="submit"
            disabled={loading || !email.trim()}
            className="btn-primary w-full justify-center mt-3"
            style={{ opacity: loading || !email.trim() ? 0.6 : 1 }}
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Sharing...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Share
              </>
            )}
          </button>
        </form>

        {/* People with access */}
        {currentShares.length > 0 && (
          <div>
            <h3 className="text-sm font-medium mb-3" style={{ color: 'var(--subtext1)' }}>
              People with access ({currentShares.length})
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {currentShares.map((share) => (
                <div
                  key={share.id}
                  className="flex items-center justify-between p-2.5 rounded-xl"
                  style={{ background: 'var(--surface0)' }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                      style={{ background: 'var(--lavender)', color: 'var(--base)' }}
                    >
                      {share.user.name[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--text)' }}>
                        {share.user.name}
                      </p>
                      <p className="text-xs truncate" style={{ color: 'var(--overlay0)' }}>
                        {share.user.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`badge ${share.permission === 'edit' ? 'badge-edit' : 'badge-view'}`}>
                      {share.permission === 'edit' ? 'Editor' : 'Viewer'}
                    </span>
                    <button
                      id={`revoke-access-${share.user.id}`}
                      onClick={() => revokeAccess(share)}
                      disabled={revokingId === share.id}
                      className="w-6 h-6 flex items-center justify-center rounded-lg transition-all text-xs"
                      style={{ color: 'var(--overlay1)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--red)'
                        e.currentTarget.style.background = 'rgba(243,139,168,0.1)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--overlay1)'
                        e.currentTarget.style.background = 'transparent'
                      }}
                      title="Revoke access"
                    >
                      {revokingId === share.id ? (
                        <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentShares.length === 0 && (
          <div className="text-center py-4" style={{ color: 'var(--overlay0)' }}>
            <p className="text-sm">Only you have access to this document</p>
          </div>
        )}

        {/* Tip */}
        <div
          className="mt-4 p-3 rounded-xl text-xs"
          style={{ background: 'var(--surface0)', color: 'var(--overlay1)' }}
        >
          <strong style={{ color: 'var(--subtext0)' }}>Tip:</strong> Demo accounts —{' '}
          <code style={{ color: 'var(--blue)' }}>alice@ajaia.com</code>,{' '}
          <code style={{ color: 'var(--blue)' }}>bob@ajaia.com</code>,{' '}
          <code style={{ color: 'var(--blue)' }}>carol@ajaia.com</code>
        </div>
      </div>
    </div>
  )
}
