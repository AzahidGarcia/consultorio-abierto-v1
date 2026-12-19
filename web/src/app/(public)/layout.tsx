import { PublicNav } from '@/components/layout/public-nav'
import { Footer } from '@/components/layout/footer'

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-brand-bg">
      <PublicNav />
      <main className="flex-1 page-enter">{children}</main>
      <Footer />
    </div>
  )
}
