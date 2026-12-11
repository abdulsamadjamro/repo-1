import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/app/layouts/MainLayout'
import { ComparePage } from '@/pages/ComparePage'
import { CustomerDashboardPage } from '@/pages/CustomerDashboardPage'
import { HomePage } from '@/pages/HomePage'
import { SellerDashboardPage } from '@/pages/SellerDashboardPage'

const queryClient = new QueryClient()

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/customer" element={<CustomerDashboardPage />} />
            <Route path="/seller" element={<SellerDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
