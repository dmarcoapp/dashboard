import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { redirectAfterSignIn } from '@/lib/auth-redirect';

interface PublicRouteProps {
  children: React.ReactNode;
}

export function PublicRoute({ children }: PublicRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  // Signing in makes this page give way, so it sends the browser on to where
  // the sign-in was for, not always to the dashboard.
  if (isAuthenticated) {
    return <Navigate to={redirectAfterSignIn(location.state)} replace />;
  }

  return <>{children}</>;
}
