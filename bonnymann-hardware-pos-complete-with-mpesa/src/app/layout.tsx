// FILE: src/app/layout.tsx
// UPDATED LAYOUT WITH ELDOCITY BRANDING

import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Eldocity POS - Hardware Solutions Management System',
  description: 'Complete Point of Sale system for Eldocity hardware store in Kenya. Manage inventory, sales, customers, and more.',
  keywords: ['POS', 'Point of Sale', 'Hardware Store', 'Tools', 'Kenya', 'Inventory Management', 'M-Pesa', 'Eldocity'],
  authors: [{ name: 'Eldocity POS Team' }],
  creator: 'Eldocity POS',
  publisher: 'Eldocity Limited',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://eldocity-hardware.vercel.app'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Eldocity POS - Hardware Solutions Management System',
    description: 'Complete Point of Sale system for hardware stores in Kenya',
    url: 'https://eldocity-hardware.vercel.app',
    siteName: 'Eldocity POS',
    locale: 'en_KE',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Eldocity POS - Hardware Solutions Management System',
    description: 'Complete Point of Sale system for hardware stores in Kenya',
    creator: '@eldocityltd',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Favicon and icons */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        
        {/* Theme color for mobile browsers - Eldocity green */}
        <meta name="theme-color" content="#059669" />
        <meta name="msapplication-TileColor" content="#059669" />
        
        {/* Performance optimizations */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        {children}
      </body>
    </html>
  )
}
