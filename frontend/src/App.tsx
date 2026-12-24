import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, createMemoryRouter, Navigate, RouterProvider, type RouteObject } from 'react-router'
import { Toaster } from 'sonner'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { MainLayout } from '@/components/layout/MainLayout'
import { useUser } from '@/store/userStore'

const page = (load: () => Promise<{ default: React.ComponentType }>) => {
  const P = lazy(load)
  return <Suspense fallback={<div className="min-h-[70vh]" />}><P /></Suspense>
}

const routes: RouteObject[] = [
  { path: '/login', element: page(() => import('@/pages/Login')) },
  {
    element: <MainLayout />,
    children: [
      { path: '/', element: page(() => import('@/pages/Home')) },
      { path: '/explore', element: page(() => import('@/pages/Explore')) },
      { path: '/search', element: page(() => import('@/pages/Search')) },
      { path: '/watch/:id', element: page(() => import('@/pages/Watch')) },
      { path: '/library', element: page(() => import('@/pages/Library')) },
      { path: '/history', element: page(() => import('@/pages/History')) },
      { path: '/profile', element: page(() => import('@/pages/Profile')) },
      { path: '/settings', element: page(() => import('@/pages/Settings')) },
    ],
  },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: page(() => import('@/pages/admin/Overview')) },
      { path: 'events', element: page(() => import('@/pages/admin/Events')) },
      { path: 'retrieval', element: page(() => import('@/pages/admin/Retrieval')) },
      { path: 'ranking', element: page(() => import('@/pages/admin/Ranking')) },
      { path: 'users', element: page(() => import('@/pages/admin/UserInsights')) },
      { path: 'evaluation', element: page(() => import('@/pages/admin/ModelEvaluation')) },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]

/** Preview builds run inside another page, so they keep the address in memory. */
const router = import.meta.env.VITE_PREVIEW
  ? createMemoryRouter(routes, { initialEntries: [useUser.getState().user ? '/' : '/login'] })
  : createBrowserRouter(routes, { basename: import.meta.env.BASE_URL })

export default function App() {
  const theme = useUser((s) => s.settings.theme)
  const effects = useUser((s) => s.settings.effects)
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    document.documentElement.classList.toggle('calm', !effects)
  }, [theme, effects])
  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="bottom-center" theme={theme} toastOptions={{ style: { background: 'var(--panel)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 14, fontSize: 15, fontFamily: 'var(--font-sans)' } }} />
    </>
  )
}
