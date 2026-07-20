import { Navigate } from 'react-router-dom';
import { useSellerAuth } from '../hooks/useSellerAuth';

export default function SellerProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useSellerAuth();

  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/usajili" replace />;
  return <>{children}</>;
}
