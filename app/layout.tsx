import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/Providers'
import { Toaster } from 'react-hot-toast'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'AjaiaDoc - Collaborative Document Editor',
  description: 'A powerful collaborative document editor for your team. Create, edit, and share documents with ease.',
  keywords: ['document editor', 'collaboration', 'rich text', 'team', 'Ajaia'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#1e1e2e',
                color: '#cdd6f4',
                border: '1px solid #313244',
                borderRadius: '12px',
                fontSize: '14px',
              },
              success: {
                iconTheme: { primary: '#a6e3a1', secondary: '#1e1e2e' },
              },
              error: {
                iconTheme: { primary: '#f38ba8', secondary: '#1e1e2e' },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
