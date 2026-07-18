'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        toast.error('Invalid email or password')
      } else {
        toast.success('Welcome back!')
        router.push('/dashboard')
        router.refresh()
      }
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const fillCredentials = (userEmail: string) => {
    setEmail(userEmail)
    setPassword('ajaia123')
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background decorations */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 20% 20%, rgba(180,190,254,0.08) 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(137,180,250,0.06) 0%, transparent 50%)',
        }}
      />
      <div
        className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full blur-3xl opacity-10"
        style={{ background: 'var(--lavender)' }}
      />
      <div
        className="absolute bottom-1/4 right-1/4 w-48 h-48 rounded-full blur-3xl opacity-8"
        style={{ background: 'var(--blue)' }}
      />

      <div className="relative z-10 w-full max-w-md mx-4 animate-fade-in">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{
              background: 'linear-gradient(135deg, var(--lavender), var(--blue))',
            }}
          >
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" style={{ color: '#1e1e2e' }}>
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold gradient-text">AjaiaDoc</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--subtext0)' }}>
            Collaborative documents for modern teams
          </p>
        </div>

        {/* Login Card */}
        <div className="card p-8">
          <h2 className="text-xl font-semibold mb-6" style={{ color: 'var(--text)' }}>
            Sign in to your account
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--subtext1)' }}>
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--subtext1)' }}>
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
                required
                autoComplete="current-password"
              />
            </div>

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3 mt-2"
              style={{ opacity: loading ? 0.7 : 1 }}
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {/* Demo accounts */}
          <div
            className="mt-6 pt-6 border-t"
            style={{ borderColor: 'var(--surface0)' }}
          >
            <p className="text-xs font-medium mb-3 text-center" style={{ color: 'var(--overlay1)' }}>
              DEMO ACCOUNTS (password: ajaia123)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Alice', email: 'alice@ajaia.com' },
                { label: 'Bob', email: 'bob@ajaia.com' },
                { label: 'Carol', email: 'carol@ajaia.com' },
              ].map((user) => (
                <button
                  key={user.email}
                  id={`quick-login-${user.label.toLowerCase()}`}
                  onClick={() => fillCredentials(user.email)}
                  className="text-xs py-2 px-3 rounded-lg transition-all duration-150 text-center"
                  style={{
                    background: 'var(--surface0)',
                    color: 'var(--subtext1)',
                    border: '1px solid var(--surface1)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--surface1)'
                    e.currentTarget.style.color = 'var(--text)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'var(--surface0)'
                    e.currentTarget.style.color = 'var(--subtext1)'
                  }}
                >
                  {user.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center mt-6 text-xs" style={{ color: 'var(--overlay0)' }}>
          Ajaia LLC · AI-Native Developer Assignment
        </p>
      </div>
    </div>
  )
}
