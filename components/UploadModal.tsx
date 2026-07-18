'use client'

import { useState, useRef, useCallback } from 'react'
import toast from 'react-hot-toast'

interface UploadModalProps {
  onClose: () => void
  onSuccess: (doc: { id: string; title: string }) => void
}

export function UploadModal({ onClose, onSuccess }: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const SUPPORTED_TYPES = ['.txt', '.md', '.docx']

  const handleFile = (f: File) => {
    const ext = '.' + f.name.split('.').pop()?.toLowerCase()
    if (!SUPPORTED_TYPES.includes(ext)) {
      toast.error(`Unsupported file type. Please upload: ${SUPPORTED_TYPES.join(', ')}`)
      return
    }
    setFile(f)
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }

  const handleDragLeave = () => setDragging(false)

  const handleUpload = async () => {
    if (!file) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (res.ok) {
        onSuccess(data.document)
      } else {
        toast.error(data.error || 'Upload failed')
      }
    } catch {
      toast.error('Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
              Import from file
            </h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--subtext0)' }}>
              Converts your file into an editable document
            </p>
          </div>
          <button
            id="close-upload-modal"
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

        {/* Supported formats note */}
        <div
          className="flex items-center gap-2 p-3 rounded-xl mb-4 text-sm"
          style={{ background: 'rgba(137,180,250,0.1)', border: '1px solid rgba(137,180,250,0.2)', color: 'var(--blue)' }}
        >
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Supported: <strong>.txt</strong>, <strong>.md</strong>, <strong>.docx</strong> only
        </div>

        {/* Drop zone */}
        <div
          id="upload-dropzone"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer rounded-xl p-8 text-center transition-all border-2 border-dashed mb-4"
          style={{
            borderColor: dragging ? 'var(--lavender)' : file ? 'var(--green)' : 'var(--surface1)',
            background: dragging
              ? 'rgba(180,190,254,0.05)'
              : file
              ? 'rgba(166,227,161,0.05)'
              : 'var(--surface0)',
          }}
        >
          <input
            ref={fileInputRef}
            id="file-input"
            type="file"
            accept=".txt,.md,.docx"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
            }}
          />

          {file ? (
            <div className="flex flex-col items-center gap-2">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(166,227,161,0.15)' }}
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: 'var(--green)' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="font-medium" style={{ color: 'var(--text)' }}>
                {file.name}
              </p>
              <p className="text-xs" style={{ color: 'var(--overlay1)' }}>
                {formatSize(file.size)}
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setFile(null)
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
                className="text-xs mt-1"
                style={{ color: 'var(--overlay0)' }}
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--surface1)' }}
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: 'var(--overlay1)' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </div>
              <div>
                <p className="font-medium" style={{ color: 'var(--subtext1)' }}>
                  Drop file here or <span style={{ color: 'var(--lavender)' }}>browse</span>
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--overlay0)' }}>
                  .txt, .md, .docx up to 10MB
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            id="upload-cancel-btn"
            onClick={onClose}
            className="btn-secondary flex-1 justify-center"
          >
            Cancel
          </button>
          <button
            id="upload-submit-btn"
            onClick={handleUpload}
            disabled={!file || uploading}
            className="btn-primary flex-1 justify-center"
            style={{ opacity: !file || uploading ? 0.6 : 1 }}
          >
            {uploading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Importing...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Import as Document
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
