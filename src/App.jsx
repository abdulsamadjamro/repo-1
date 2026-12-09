import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/app/layouts/MainLayout'
import { AdminDashboardPage } from '@/pages/AdminDashboardPage'
import { AuthPage } from '@/pages/AuthPage'
import { ComparePage } from '@/pages/ComparePage'
import { CustomerDashboardPage } from '@/pages/CustomerDashboardPage'
import { DealsPage } from '@/pages/DealsPage'
import { HomePage } from '@/pages/HomePage'
import { ProductDetailPage } from '@/pages/ProductDetailPage'
import { SellerDashboardPage } from '@/pages/SellerDashboardPage'
import { SellerDetailPage } from '@/pages/SellerDetailPage'
import { useAppStore } from '@/shared/store/useAppStore'

const queryClient = new QueryClient()

function AppBootstrap({ children }) {
  const bootstrapApp = useAppStore((s) => s.bootstrapApp)

  useEffect(() => {
    bootstrapApp()
  }, [bootstrapApp])

  return children
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppBootstrap>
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
              <Route path="/auth" element={<AuthPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </AppBootstrap>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
