import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: 'MOSAIC: Personal Assistant (frontend preview)',
  description:
    'MOSAIC is a local-first personal AI assistant. This frontend preview uses synthetic simulated data and does not connect to any backend.',
};

export const viewport: Viewport = {
  themeColor: '#08090b',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} bg-background`} data-theme="dark">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
