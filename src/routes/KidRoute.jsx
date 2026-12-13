import { Navigate, Outlet } from 'react-router-dom';
import { useKidAuth } from '../context/KidAuthContext';

export default function KidRoute() {
  const { isAuthenticated, loading } = useKidAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-sky-100">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}