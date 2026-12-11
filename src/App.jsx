import { lazy, Suspense, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/app/layouts/MainLayout'
import { HomePage } from '@/pages/HomePage'
import { useAppStore } from '@/shared/store/useAppStore'

const AdminDashboardPage = lazy(() =>
  import('@/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
)
const AuthPage = lazy(() =>
  import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage }))
)
const ComparePage = lazy(() =>
  import('@/pages/ComparePage').then((m) => ({ default: m.ComparePage }))
)
const CustomerDashboardPage = lazy(() =>
  import('@/pages/CustomerDashboardPage').then((m) => ({ default: m.CustomerDashboardPage }))
)
const DealsPage = lazy(() =>
  import('@/pages/DealsPage').then((m) => ({ default: m.DealsPage }))
)
const IndustryReportsPage = lazy(() =>
  import('@/pages/IndustryReportsPage').then((m) => ({ default: m.IndustryReportsPage }))
)
const ProductDetailPage = lazy(() =>
  import('@/pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
)
const SellerDashboardPage = lazy(() =>
  import('@/pages/SellerDashboardPage').then((m) => ({ default: m.SellerDashboardPage }))
)
const SellerDetailPage = lazy(() =>
  import('@/pages/SellerDetailPage').then((m) => ({ default: m.SellerDetailPage }))
)

const queryClient = new QueryClient()

function AppBootstrap({ children }) {
  const bootstrapApp = useAppStore((s) => s.bootstrapApp)

  useEffect(() => {
    bootstrapApp()
  }, [bootstrapApp])

  return children
}

function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20 text-sm font-medium text-emerald-800">
      Loading KhanaIQ...
    </div>
  )
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppBootstrap>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/deals" element={<DealsPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/product/:productId" element={<ProductDetailPage />} />
                <Route path="/seller/:sellerId" element={<SellerDetailPage />} />
                <Route path="/customer" element={<CustomerDashboardPage />} />
                <Route path="/seller" element={<SellerDashboardPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/reports" element={<IndustryReportsPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </Suspense>
        </AppBootstrap>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
