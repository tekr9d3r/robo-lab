import type { Metadata } from 'next'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: 'Unit-7 | Humanoid Robot Lab',
  description: 'An AI-driven physics humanoid robot — learn how humanoids move',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#080808] text-zinc-200 h-screen w-screen overflow-hidden">
        {children}
      </body>
    </html>
  )
}
