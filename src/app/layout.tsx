import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'LinkForge Resolver',
  description: 'Link unshortening, redirect-chain inspection, and gate diagnostics',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#09090b] text-slate-100 antialiased">{children}</body>
    </html>
  )
}
