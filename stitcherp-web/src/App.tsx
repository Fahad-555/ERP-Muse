import { lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DEMO_MODE } from './services/api';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';
import Spinner from './components/ui/Spinner';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Programs = lazy(() => import('./pages/Programs'));
const ProgramDetail = lazy(() => import('./pages/ProgramDetail'));
const BomWorkspace = lazy(() => import('./pages/BomWorkspace'));
const Accessories = lazy(() => import('./pages/Accessories'));
const CreateBom = lazy(() => import('./pages/CreateBom'));
const PurchaseOrders = lazy(() => import('./pages/PurchaseOrders'));
const Approvals = lazy(() => import('./pages/Approvals'));
const Reports = lazy(() => import('./pages/Reports'));
const Masters = lazy(() => import('./pages/Masters'));

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      {(() => { const Router = DEMO_MODE ? HashRouter : BrowserRouter; return <Router>
        <Suspense fallback={<Spinner label="Loading page…" />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/programs" element={<Programs />} />
              <Route path="/programs/new" element={<Programs />} />
              <Route path="/programs/:id" element={<ProgramDetail />} />
              <Route path="/bom-workspace" element={<BomWorkspace />} />
              <Route path="/accessories" element={<Accessories />} />
              <Route path="/boms/new" element={<CreateBom />} />
              <Route path="/purchase-orders" element={<PurchaseOrders />} />
              <Route path="/approvals" element={<Approvals />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/masters" element={<Masters />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </Router>; })()}
    </AuthProvider>
  );
}
