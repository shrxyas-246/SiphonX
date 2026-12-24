import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useUser } from '@/store/userStore'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'

export function MainLayout() {
  const user = useUser((s) => s.user)
  const { pathname } = useLocation()
  useEffect(() => { scrollTo(0, 0) }, [pathname])
  if (!user) return <Navigate to="/login" replace />
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="min-w-0 grow">
        <Navbar />
        <main className="overflow-x-clip pb-24 sm:pb-16"><Outlet /></main>
      </div>
    </div>
  )
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {children}
    </div>
  )
}
export const PAGE = 'mx-auto w-full max-w-[1500px] px-4 pt-7 sm:px-6 lg:px-8'
