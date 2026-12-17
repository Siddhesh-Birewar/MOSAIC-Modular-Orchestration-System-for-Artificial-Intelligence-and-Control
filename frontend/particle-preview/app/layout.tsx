import type { Metadata, Viewport } from 'next'
import './globals.css'
import './workspaces.css'
import './floating-assistant.css'

export const metadata: Metadata = {
  title: 'MOSAIC — Personal AI OS',
  description: 'MOSAIC is a focused personal intelligence workspace with an interactive procedural 3D presence, conversation, and thoughtful tools.',
  applicationName: 'MOSAIC',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#08090d',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
